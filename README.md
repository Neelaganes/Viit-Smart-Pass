# VIIT Smart Pass

## Entire System Use Case Diagram

```mermaid
flowchart LR
    subgraph Actors["Actors"]
        Student(["Student"])
        CR(["Class Representative (CR)"])
        Faculty(["Faculty"])
        HOD(["Head of Department (HOD)"])
        Principal(["Principal"])
        Admin(["Admin"])
    end

    subgraph System["VIIT Smart Pass"]
        subgraph Auth["Authentication"]
            UC_LoginCollege["Sign In (College Portal)"]
            UC_LoginAdmin["Sign In (Admin / Principal Portal)"]
        end

        subgraph StudentUC["Student & CR Use Cases"]
            UC_StuProfile["View Own Profile"]
            UC_CreateReq["Submit Permission Request"]
            UC_ViewOwnReq["View & Track Own Requests"]
            UC_ViewOwnActive["View Own Active Passes"]
            UC_CRSection["View Section Active Permissions"]
        end

        subgraph FacultyUC["Faculty Use Cases"]
            UC_FacView["View Assigned Section Requests"]
            UC_FacDecide["Approve (to HOD) or Reject Request"]
            UC_FacCR["Assign / Revoke CR (max 2 per section & year)"]
        end

        subgraph HodUC["HOD Use Cases"]
            UC_HodView["View Department Requests"]
            UC_HodDecide["Approve / Forward Internship / Reject"]
            UC_HodApproved["View Department Approved Permissions"]
        end

        subgraph PrincipalUC["Principal Use Cases"]
            UC_PrinView["View Internship Requests (All Depts)"]
            UC_PrinDecide["Final Approve / Reject Internship"]
        end

        subgraph AdminUC["Admin Use Cases"]
            UC_AdmOverview["View Institute Overview Totals"]
            UC_AdmDepts["Manage Departments & Sections"]
            UC_AdmFaculty["Manage Faculty & HOD Accounts"]
            UC_AdmAssignSec["Assign Faculty to Sections"]
            UC_AdmStudents["Manage Students & Faculty Mapping"]
        end
    end

    Student --> UC_LoginCollege
    Student --> UC_StuProfile
    Student --> UC_CreateReq
    Student --> UC_ViewOwnReq
    Student --> UC_ViewOwnActive

    CR -. "inherits Student" .-> Student
    CR --> UC_CRSection

    Faculty --> UC_LoginCollege
    Faculty --> UC_FacView
    Faculty --> UC_FacDecide
    Faculty --> UC_FacCR

    HOD --> UC_LoginCollege
    HOD --> UC_HodView
    HOD --> UC_HodDecide
    HOD --> UC_HodApproved

    Principal --> UC_LoginAdmin
    Principal --> UC_PrinView
    Principal --> UC_PrinDecide

    Admin --> UC_LoginAdmin
    Admin --> UC_AdmOverview
    Admin --> UC_AdmDepts
    Admin --> UC_AdmFaculty
    Admin --> UC_AdmAssignSec
    Admin --> UC_AdmStudents
```

---

## End-to-End Request Approval Lifecycle

```mermaid
stateDiagram-v2
    [*] --> PENDING_FACULTY: Student submits request

    PENDING_FACULTY --> PENDING_HOD: Faculty approves
    PENDING_FACULTY --> REJECTED: Faculty rejects

    PENDING_HOD --> APPROVED: HOD approves (HEALTH_LEAVE / PERSONAL_LEAVE / OTHER)
    PENDING_HOD --> PENDING_PRINCIPAL: HOD approves (INTERNSHIP)
    PENDING_HOD --> REJECTED: HOD rejects

    PENDING_PRINCIPAL --> APPROVED: Principal approves (INTERNSHIP)
    PENDING_PRINCIPAL --> REJECTED: Principal rejects (INTERNSHIP)

    APPROVED --> ActivePass: Now within from_datetime .. to_datetime
    ActivePass --> [*]: Window expires
    REJECTED --> [*]
```

---

## Student Workflow

```mermaid
flowchart TD
    S_Start(["Start"]) --> S_Login["Sign in on College Portal (student_id + password + STUDENT role)"]
    S_Login --> S_Auth{"Valid credentials?"}
    S_Auth -- "No" --> S_Err["Show invalid credentials error"] --> S_Login
    S_Auth -- "Yes" --> S_Dash["Student Dashboard (profile, KPIs, active passes, recent requests)"]

    S_Dash --> S_Action{"Choose Action"}

    S_Action -- "New Request" --> S_Form["Fill request form (type, from/to datetime, optional reason)"]
    S_Form --> S_ValTime{"to_datetime > from_datetime?"}
    S_ValTime -- "No" --> S_FormErr["Show validation error"] --> S_Form
    S_ValTime -- "Yes" --> S_ValPast{"HEALTH_LEAVE or start not in past?"}
    S_ValPast -- "No" --> S_FormErr
    S_ValPast -- "Yes" --> S_ValOverlap{"Overlaps pending/approved request?"}
    S_ValOverlap -- "Yes" --> S_Conflict["Show conflict error (409)"] --> S_Form
    S_ValOverlap -- "No" --> S_Created["Request created with status PENDING_FACULTY"]
    S_Created --> S_Dash

    S_Action -- "My Requests" --> S_List["View & filter own requests by status"]
    S_List --> S_Detail["View request details & approval status"]
    S_Detail --> S_Dash

    S_Action -- "Active Permissions" --> S_Active["View APPROVED passes valid right now"]
    S_Active --> S_Dash
```

---

## Class Representative (CR) Workflow

```mermaid
flowchart TD
    CR_Start(["Start"]) --> CR_Login["Sign in on College Portal (student_id + password + STUDENT role)"]
    CR_Login --> CR_Check{"cr flag enabled?"}
    CR_Check -- "No" --> CR_Std["Assigned STUDENT role"]
    CR_Check -- "Yes" --> CR_Role["Assigned CR role (inherits all Student workflows)"]

    CR_Role --> CR_Dash["Student Dashboard + CR Section Permissions Panel"]
    CR_Dash --> CR_Choice{"Choose Action"}

    CR_Choice -- "Student Actions" --> CR_StdFlow["Submit requests, track own requests, view own active passes"]
    CR_StdFlow --> CR_Dash

    CR_Choice -- "Section Permissions" --> CR_Scope["Load APPROVED active passes for same dept, section & academic year"]
    CR_Scope --> CR_View["View classmates currently on approved permission"]
    CR_View --> CR_Detail["Open authorized active pass details"]
    CR_Detail --> CR_Dash
```

---

## Faculty Workflow

```mermaid
flowchart TD
    F_Start(["Start"]) --> F_Login["Sign in on College Portal (faculty_id + password + FACULTY role)"]
    F_Login --> F_Dash["Faculty Dashboard (assigned scope, KPIs, pending preview)"]

    F_Dash --> F_Action{"Choose Action"}

    F_Action -- "Review Requests" --> F_List["List requests assigned to faculty in assigned sections"]
    F_List --> F_Filter["Filter by status (e.g., PENDING_FACULTY)"]
    F_Filter --> F_Open["Open request details"]
    F_Open --> F_Pending{"Status is PENDING_FACULTY?"}
    F_Pending -- "No" --> F_ReadOnly["Read-only view"] --> F_Dash
    F_Pending -- "Yes" --> F_Dec{"Decision"}
    F_Dec -- "Approve" --> F_ToHod["fac_approval = true; status -> PENDING_HOD"] --> F_Dash
    F_Dec -- "Reject" --> F_Rej["fac_approval = false; status -> REJECTED"] --> F_Dash

    F_Action -- "Assign / Revoke CR" --> F_StuList["List students in own dept & assigned sections"]
    F_StuList --> F_Toggle{"Assign or Revoke CR?"}
    F_Toggle -- "Revoke" --> F_Unset["Set cr = false"] --> F_Dash
    F_Toggle -- "Assign" --> F_Limit{"< 2 CRs in section & academic year?"}
    F_Limit -- "No" --> F_LimitErr["Show 409 conflict (max 2 CRs allowed)"] --> F_StuList
    F_Limit -- "Yes" --> F_Set["Set cr = true"] --> F_Dash
```

---

## Head of Department (HOD) Workflow

```mermaid
flowchart TD
    H_Start(["Start"]) --> H_Login["Sign in on College Portal (faculty_id + password + HOD role)"]
    H_Login --> H_Dash["HOD Dashboard (dept info, active pass count, KPIs, pending queue)"]

    H_Dash --> H_Action{"Choose Action"}

    H_Action -- "Review Requests" --> H_List["List department requests (filter by status, type, section, year)"]
    H_List --> H_Open["Open request details"]
    H_Open --> H_Pending{"Status is PENDING_HOD?"}
    H_Pending -- "No" --> H_ReadOnly["Read-only view"] --> H_Dash
    H_Pending -- "Yes" --> H_Dec{"Decision"}
    H_Dec -- "Reject" --> H_Rej["hod_approval = false; status -> REJECTED"] --> H_Dash
    H_Dec -- "Approve" --> H_Type{"req_type == INTERNSHIP?"}
    H_Type -- "Yes" --> H_ToPrin["hod_approval = true; status -> PENDING_PRINCIPAL"] --> H_Dash
    H_Type -- "No" --> H_Approve["hod_approval = true; status -> APPROVED"] --> H_Dash

    H_Action -- "Approved Permissions" --> H_Approved["View dept APPROVED passes (filter by section, year, type, active_only)"]
    H_Approved --> H_Dash
```

---

## Principal Workflow

```mermaid
flowchart TD
    P_Start(["Start"]) --> P_Login["Sign in on Admin / Principal Portal (username + password)"]
    P_Login --> P_Dash["Principal Dashboard (internship KPIs, pending / approved / rejected lists)"]

    P_Dash --> P_List["View all INTERNSHIP requests across departments (filter by status, dept)"]
    P_List --> P_Open["Open INTERNSHIP request details"]
    P_Open --> P_Pending{"Status is PENDING_PRINCIPAL?"}
    P_Pending -- "No" --> P_ReadOnly["Read-only view"] --> P_Dash
    P_Pending -- "Yes" --> P_Dec{"Decision"}
    P_Dec -- "Approve" --> P_App["principal_approval = true; status -> APPROVED"] --> P_Dash
    P_Dec -- "Reject" --> P_Rej["principal_approval = false; status -> REJECTED"] --> P_Dash
```

---

## Admin Workflow

```mermaid
flowchart TD
    A_Start(["Start"]) --> A_Login["Sign in on Admin / Principal Portal (username + password)"]
    A_Login --> A_Dash["Admin Dashboard (departments, faculty, HODs, students totals)"]

    A_Dash --> A_Mod{"Select Management Module"}

    A_Mod -- "Departments" --> A_Dept["Create / Edit / Delete departments & section lists"]
    A_Dept --> A_DeptRule["Auto-computes total_dept_sections; delete blocked if referenced"]
    A_DeptRule --> A_Dash

    A_Mod -- "Faculty & HODs" --> A_Fac["Create / Edit / Delete faculty & HOD accounts"]
    A_Fac --> A_FacRule["Validate assigned_sections in department; delete blocked if referenced"]
    A_FacRule --> A_Dash

    A_Mod -- "Section Assignments" --> A_Sec["Assign valid department sections to faculty members"]
    A_Sec --> A_Dash

    A_Mod -- "Students" --> A_Stu["Create / Edit / Delete student records & map to faculty"]
    A_Stu --> A_StuRule["Validate section & same-dept faculty; enforce max 2 CRs per section/year"]
    A_StuRule --> A_Reassign{"Faculty changed on update?"}
    A_Reassign -- "Yes" --> A_Move["Move only PENDING_FACULTY requests to new faculty (keep history)"] --> A_Dash
    A_Reassign -- "No" --> A_Dash
```
