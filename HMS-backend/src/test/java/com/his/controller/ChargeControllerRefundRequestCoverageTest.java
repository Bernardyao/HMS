package com.his.controller;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

@DisplayName("ChargeController.RefundRequest 覆盖率测试")
class ChargeControllerRefundRequestCoverageTest {

    @Test
    @DisplayName("应该覆盖Lombok生成方法")
    void shouldCoverLombokGeneratedMethods() {
        ChargeController.RefundRequest a = new ChargeController.RefundRequest();
        ChargeController.RefundRequest b = new ChargeController.RefundRequest();

        a.setRefundReason("原因");
        b.setRefundReason("原因");

        assertEquals("原因", a.getRefundReason());
        assertEquals(a, b);
        assertEquals(a.hashCode(), b.hashCode());
        assertEquals(a.toString(), b.toString());

        b.setRefundReason("另一个原因");
        assertNotEquals(a, b);
    }
}
