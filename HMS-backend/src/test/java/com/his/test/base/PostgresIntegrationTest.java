package com.his.test.base;

import java.nio.charset.StandardCharsets;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * PostgreSQL 集成测试基类
 *
 * <p>用于需要真实 PostgreSQL 数据库的集成测试</p>
 * <p>使用方式：
 * <pre>
 * {@code
 * @DisplayName("完整流程集成测试")
 * class WorkflowIntegrationTest extends PostgresIntegrationTest {
 *     @Test
 *     void testFullWorkflow() { ... }
 * }
 * }
 * </pre>
 *
 * @author HIS Team
 * @since 1.0
 */
@SpringBootTest
@AutoConfigureMockMvc
@Tag("postgres")
@ActiveProfiles("integration-test")
@Transactional
public abstract class PostgresIntegrationTest {

    @Autowired
    protected MockMvc mockMvc;

    @Autowired
    protected ObjectMapper objectMapper;

    @BeforeEach
    protected void setUp() throws Exception {
        setUpTest();
    }

    protected void setUpTest() throws Exception {
        // 默认空实现
    }

    protected byte[] toJson(Object object) throws Exception {
        return objectMapper.writeValueAsString(object).getBytes(StandardCharsets.UTF_8);
    }

    protected String toJsonString(Object object) throws Exception {
        return objectMapper.writeValueAsString(object);
    }
}
