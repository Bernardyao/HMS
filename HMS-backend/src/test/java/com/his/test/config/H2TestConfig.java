package com.his.test.config;

import java.sql.Connection;
import java.sql.SQLException;
import java.sql.Statement;

import javax.sql.DataSource;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

/**
 * H2测试配置 - 提供PostgreSQL兼容的函数
 */
@Configuration
@Profile("h2test")
public class H2TestConfig {

    private static final Logger LOG = LoggerFactory.getLogger(H2TestConfig.class);

    @Bean
    public CommandLineRunner initH2Functions(DataSource dataSource) {
        return args -> {
            try (Connection conn = dataSource.getConnection();
                 Statement stmt = conn.createStatement()) {

                // 创建序列
                stmt.execute("CREATE SEQUENCE IF NOT EXISTS SEQ_PATIENT_NO START WITH 1 INCREMENT BY 1");
                stmt.execute("CREATE SEQUENCE IF NOT EXISTS SEQ_REG_NO START WITH 1 INCREMENT BY 1");
                stmt.execute("CREATE SEQUENCE IF NOT EXISTS SEQ_PRESCRIPTION_NO START WITH 1 INCREMENT BY 1");
                stmt.execute("CREATE SEQUENCE IF NOT EXISTS SEQ_CHARGE_NO START WITH 1 INCREMENT BY 1");

                // 使用H2的原生Java编译创建函数
                // 注意：需要使用H2特定的语法
                createJavaFunction(stmt, "generate_patient_no", "SEQ_PATIENT_NO", "P");
                createJavaFunction(stmt, "generate_reg_no", "SEQ_REG_NO", "R");
                createJavaFunction(stmt, "generate_prescription_no", "SEQ_PRESCRIPTION_NO", "PRE");
                createJavaFunction(stmt, "generate_charge_no", "SEQ_CHARGE_NO", "C");

                LOG.info("H2 functions initialized");
            } catch (SQLException e) {
                LOG.warn("H2 init warning: {}", e.getMessage());
            }
        };
    }

    private void createJavaFunction(Statement stmt, String functionName, String sequenceName, String prefix) {
        try {
            // 使用H2的CREATE ALIAS语法，简化版本
            String javaCode = "String generate() { " +
                "long seq = NEXT VALUE FOR " + sequenceName + "; " +
                "String dateStr = java.time.LocalDate.now().toString().replace(\"-\", \"\"); " +
                "return \"" + prefix + "\" + dateStr + String.format(\"%04d\", seq % 10000); }";

            stmt.execute("CREATE ALIAS IF NOT EXISTS " + functionName + " AS '" + javaCode.replace("'", "''") + "'");
        } catch (SQLException e) {
            LOG.warn("H2 function {} creation failed: {}", functionName, e.getMessage());
        }
    }
}
