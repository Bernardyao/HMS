package com.his.test;

import java.util.logging.Logger;

import javax.sql.DataSource;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestContext;
import org.springframework.test.context.support.AbstractTestExecutionListener;

/**
 * JUnit扩展用于在每个测试执行前初始化H2数据库函数
 *
 * <p>此扩展确保每个测试都有可用的PostgreSQL兼容函数。</p>
 */
public class H2FunctionInitializer extends AbstractTestExecutionListener {

    private static final Logger LOG = Logger.getLogger(H2FunctionInitializer.class.getName());

    @Override
    public void beforeTestMethod(TestContext testContext) throws Exception {
        DataSource dataSource = testContext.getApplicationContext().getBean(DataSource.class);
        String productName;
        try (var conn = dataSource.getConnection()) {
            productName = conn.getMetaData().getDatabaseProductName();
        }
        if (productName == null || !productName.toLowerCase().contains("h2")) {
            return;
        }

        JdbcTemplate jdbc = new JdbcTemplate(dataSource);
        initializeH2Functions(jdbc);
    }

    private void initializeH2Functions(JdbcTemplate jdbc) {
        try {
            // 创建函数别名 - 患者病历号
            String createPatientNoFunction =
                "CREATE ALIAS IF NOT EXISTS generate_patient_no AS $$ String generatePatientNo() { " +
                "String dateStr = new java.text.SimpleDateFormat(\"yyyyMMdd\").format(new java.util.Date()); " +
                "String rand = java.util.UUID.randomUUID().toString().replace(\"-\", \"\").substring(0, 6); " +
                "return \"P\" + dateStr + rand; } $$";
            jdbc.execute(createPatientNoFunction);

            // 创建函数别名 - 挂号单号
            String createRegNoFunction =
                "CREATE ALIAS IF NOT EXISTS generate_reg_no AS $$ String generateRegNo() { " +
                "String dateStr = new java.text.SimpleDateFormat(\"yyyyMMdd\").format(new java.util.Date()); " +
                "String rand = java.util.UUID.randomUUID().toString().replace(\"-\", \"\").substring(0, 6); " +
                "return \"REG\" + dateStr + rand; } $$";
            jdbc.execute(createRegNoFunction);

            // 创建函数别名 - 处方号
            String createPrescriptionNoFunction =
                "CREATE ALIAS IF NOT EXISTS generate_prescription_no AS $$ String generatePrescriptionNo() { " +
                "String dateStr = new java.text.SimpleDateFormat(\"yyyyMMdd\").format(new java.util.Date()); " +
                "String rand = java.util.UUID.randomUUID().toString().replace(\"-\", \"\").substring(0, 6); " +
                "return \"PRE\" + dateStr + rand; } $$";
            jdbc.execute(createPrescriptionNoFunction);

            // 创建函数别名 - 收费单号
            String createChargeNoFunction =
                "CREATE ALIAS IF NOT EXISTS generate_charge_no AS $$ String generateChargeNo() { " +
                "String dateStr = new java.text.SimpleDateFormat(\"yyyyMMdd\").format(new java.util.Date()); " +
                "String rand = java.util.UUID.randomUUID().toString().replace(\"-\", \"\").substring(0, 6); " +
                "return \"CHG\" + dateStr + rand; } $$";
            jdbc.execute(createChargeNoFunction);

            LOG.info("[H2 INIT] H2函数初始化完成");
        } catch (Exception e) {
            LOG.warning("[H2 INIT] 函数初始化警告: " + e.getMessage());
        }
    }
}
