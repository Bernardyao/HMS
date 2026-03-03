ALTER TABLE his_sysuser
ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS his_refresh_token (
    main_id                 BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_main_id            BIGINT      NOT NULL,
    token_hash              VARCHAR(64) NOT NULL,
    created_at              TIMESTAMP   NOT NULL DEFAULT now(),
    expires_at              TIMESTAMP   NOT NULL,
    revoked_at              TIMESTAMP   DEFAULT NULL,
    replaced_by_token_hash  VARCHAR(64) DEFAULT NULL,
    created_ip              VARCHAR(50) DEFAULT NULL,
    user_agent              VARCHAR(500) DEFAULT NULL,
    CONSTRAINT fk_his_refresh_token_user FOREIGN KEY (user_main_id) REFERENCES his_sysuser(main_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_his_refresh_token_hash_unique
ON his_refresh_token (token_hash);

CREATE INDEX IF NOT EXISTS idx_his_refresh_token_user
ON his_refresh_token (user_main_id);

CREATE INDEX IF NOT EXISTS idx_his_refresh_token_expires
ON his_refresh_token (expires_at);
