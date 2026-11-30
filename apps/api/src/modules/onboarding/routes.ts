import { createApiRoute, type ApiContext } from "../../api/route.js"
import { ApiError } from "../../api/errors.js"
import { strictObject, uuid } from "../../api/validation.js"
import { getAuthConfig } from "../../auth/config.js"
import { getDatabasePool } from "../../auth/runtime.js"
import { adminKey, createCredentialProvider } from "./provider.js"
import { passwordInput, studentInput, studentPatch, studentQuery } from "./input.js"
import { createStudentRepository } from "./students.js"

// Students cannot sign up or reset their own password; admins create accounts and set passwords.
const actor = (c: ApiContext) => { if (!c.actor?.auth) throw new ApiError("UNAUTHENTICATED"); return c.actor.auth }
export function studentRoutes() {
  const routes = new Map<string, ReturnType<typeof createApiRoute>>()
  const repository = () => createStudentRepository(getDatabasePool(), createCredentialProvider(getAuthConfig(), adminKey()))
  const route = "/api/admin/students"
  routes.set(route, createApiRoute({ route, access: { kind: "protected", permission: "students:manage" }, methods: {
    GET: { body: "none", handle: c => repository().list(actor(c), studentQuery(new URL(c.request.url).searchParams)) },
    POST: { body: "json", handle: async c => ({ status: 201, data: await repository().create(actor(c), c.requestId, studentInput(c.body)) }) },
  } }))
  routes.set(`${route}/[studentId]`, createApiRoute({ route: `${route}/[studentId]`, access: { kind: "protected", permission: "students:manage", transaction: "business" }, methods: {
    PATCH: { body: "json", handle: async c => ({ data: await repository().patch(actor(c), c.requestId, uuid(c.params.studentId), studentPatch(c.body), c.authorization) }) },
  } }))
  routes.set(`${route}/[studentId]/password`, createApiRoute({ route: `${route}/[studentId]/password`, access: { kind: "protected", permission: "students:manage" }, methods: {
    PUT: { body: "json", handle: async c => {
      const input = strictObject(c.body, { password: passwordInput })
      return { data: await repository().setPassword(actor(c), c.requestId, uuid(c.params.studentId), input.password) }
    } },
  } }))
  return routes
}
