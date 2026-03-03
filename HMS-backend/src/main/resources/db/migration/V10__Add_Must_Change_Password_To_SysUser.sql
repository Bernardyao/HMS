ALTER TABLE his_sysuser
    ADD COLUMN IF NOT EXISTS must_change_password SMALLINT DEFAULT 0;

COMMENT ON COLUMN his_sysuser.must_change_password IS '是否需要修改密码（0=否，1=是）';
