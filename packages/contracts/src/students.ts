export const STUDENT_COURSES = ["BS Computer Science", "BS Information Technology", "BS Information Systems", "BS Data Science"] as const
export const STUDENT_YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year", "5th Year"] as const
export interface StudentInput {
  firstName: string
  lastName: string
  email: string
  course: typeof STUDENT_COURSES[number]
  yearLevel: typeof STUDENT_YEARS[number]
}
export interface Student extends StudentInput {
  id: string
  studentNumber: string
  status: "pending" | "active" | "inactive"
}
/** Admin-created student: the admin sets the first password (no self-service signup). */
export interface StudentCreateInput extends StudentInput { password: string }
