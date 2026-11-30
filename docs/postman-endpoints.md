# Postman endpoint coverage

Generated from the collection and checked against the runtime route registry.

## 01 · Health

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/health/live` | API liveness [Public] |
| GET | `/api/health/ready` | Database and authentication readiness [Public] |

## 02 · Session authentication

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/auth/csrf` | Get browser binding and CSRF token [Public] |
| POST | `/api/auth/login` | Log in as student or administrator [Public] |
| GET | `/api/auth/me` | Current account and session [Student/Admin] |
| POST | `/api/auth/refresh` | Refresh session cookies [Authenticated] |
| POST | `/api/auth/logout` | Log out and clear session [Public] |

## 04 · Company directory

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/companies` | List and search active companies [Student/Admin] |
| GET | `/api/companies/{{companyId}}` | Company details [Student/Admin] |

## 05 · My bookmarks

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/me/bookmarks` | List my bookmarked companies [Student] |
| PUT | `/api/me/bookmarks/{{companyId}}` | Bookmark a company [Student] |
| DELETE | `/api/me/bookmarks/{{companyId}}` | Remove my bookmark [Student] |

## 06 · Interview categories

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/categories` | List active categories [Student/Admin] |
| GET | `/api/categories/{{categoryId}}/pipeline` | Preview category question pipeline [Student/Admin] |

## 07 · My interview attempts

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/me/interview-attempts` | List my attempts [Student] |
| POST | `/api/me/interview-attempts` | Start or resume attempt [Student] |
| GET | `/api/me/interview-attempts/{{attemptId}}` | Read attempt and select next question [Student] |
| PUT | `/api/me/interview-attempts/{{attemptId}}/answers/{{attemptQuestionId}}` | Save answer draft [Student] |
| POST | `/api/me/interview-attempts/{{attemptId}}/answers/{{attemptQuestionId}}/submit` | Submit answer for evaluation [Student] |
| POST | `/api/me/interview-attempts/{{attemptId}}/complete` | Complete evaluated attempt [Student] |

## 08 · Admin — Companies and images

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/admin/companies` | List all companies [Admin] |
| POST | `/api/admin/companies` | Create test company [Admin] |
| PATCH | `/api/admin/companies/{{companyId}}` | Update company [Admin] |
| POST | `/api/admin/company-images` | Upload company image [Admin] |

## 09 · Admin — Student registry

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/admin/students` | List student records [Admin] |
| POST | `/api/admin/students` | Create student with a starting password [Admin] |
| PATCH | `/api/admin/students/{{studentId}}` | Update student profile [Admin] |
| PUT | `/api/admin/students/{{studentId}}/password` | Set a new student password (signs them out everywhere) [Admin] |

## 10 · Admin — Categories and question bank

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/admin/categories` | List all categories [Admin] |
| POST | `/api/admin/categories` | Create test category [Admin] |
| PATCH | `/api/admin/categories/{{categoryId}}` | Update category [Admin] |
| GET | `/api/admin/categories/{{categoryId}}/questions` | List category questions [Admin] |
| POST | `/api/admin/categories/{{categoryId}}/questions` | Create written question [Admin] |
| PATCH | `/api/admin/questions/{{questionId}}` | Update question [Admin] |
