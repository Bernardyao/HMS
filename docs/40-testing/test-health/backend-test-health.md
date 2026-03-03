# HMS 后端测试健康度快照

本文件用于在仓库内保留一份可追溯的测试健康度“快照”。最新结果以 CI 产物中的 `backend-reports` 为准（包含 `build/reports/test-health/backend-test-health.md`）。

## 当前快照

- JUnit：tests=626 failures=0 errors=0 skipped=0 time=196.83s
- JaCoCo：line=72.37% branch=60.70%

## 慢用例（>2s，Top5）

- 8.11s com.his.controller.ChargeControllerTest#测试创建收费单 - 成功
- 4.96s com.his.controller.AuditLogControllerTest#应该能够搜索审计日志（无过滤条件）
- 4.50s com.his.controller.BasicDataControllerTest#testGetDoctorsByDepartment_OrderedByCode()
- 4.23s com.his.common.GlobalExceptionHandlerTest#testHandleDataIntegrityViolationException_DuplicateRegistration()
- 2.97s com.his.controller.AuthControllerTest#测试登录成功

