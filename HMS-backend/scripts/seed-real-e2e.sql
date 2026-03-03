INSERT INTO his_department (dept_code, name, status, is_deleted)
VALUES ('IM', '内科', 1, 0);

INSERT INTO his_sysuser (username, password, name, status, is_deleted, role_code, department_main_id)
VALUES
  ('admin', 'invalid', '管理员', 1, 0, 'ADMIN', NULL),
  ('doctor001', 'invalid', '李医生', 1, 0, 'DOCTOR', (SELECT main_id FROM his_department WHERE dept_code = 'IM' LIMIT 1)),
  ('nurse001', 'invalid', '张护士', 1, 0, 'NURSE', (SELECT main_id FROM his_department WHERE dept_code = 'IM' LIMIT 1)),
  ('pharmacist001', 'invalid', '王药师', 1, 0, 'PHARMACIST', NULL),
  ('cashier001', 'invalid', '赵收费员', 1, 0, 'CASHIER', NULL);

