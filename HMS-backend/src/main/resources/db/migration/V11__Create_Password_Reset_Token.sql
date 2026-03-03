-- ================================================================================
-- Flyway Version: V11
-- Description: 创建密码重置令牌表（一次性令牌）
-- ================================================================================

CREATE TABLE his_password_reset_token (
    main_id         BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_main_id    BIGINT      NOT NULL,
    token_hash      VARCHAR(64) NOT NULL,
    expires_at      TIMESTAMP   NOT NULL,
    used_at         TIMESTAMP   DEFAULT NULL,
    created_at      TIMESTAMP   NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_his_password_reset_token_hash ON his_password_reset_token (token_hash);
CREATE INDEX idx_his_password_reset_token_user ON his_password_reset_token (user_main_id, created_at DESC);
