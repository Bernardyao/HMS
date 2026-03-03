-- H2-compatible function definitions for testing
-- This file is loaded automatically by Spring Boot for H2 test profile

-- Create sequences
CREATE SEQUENCE IF NOT EXISTS SEQ_PATIENT_NO START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS SEQ_REG_NO START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS SEQ_PRESCRIPTION_NO START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS SEQ_CHARGE_NO START WITH 1 INCREMENT BY 1;

-- Note: H2 doesn't support creating Java-based functions via SQL easily.
-- The actual function implementations are provided by H2FunctionInitializer class.
