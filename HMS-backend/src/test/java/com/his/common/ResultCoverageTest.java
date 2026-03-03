package com.his.common;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

@DisplayName("Result 覆盖率测试")
class ResultCoverageTest {

    @Test
    @DisplayName("应该覆盖所有静态工厂方法与Lombok生成方法")
    void shouldCoverFactoriesAndLombokGeneratedMethods() {
        Result<Void> successVoid = Result.success();
        assertEquals(200, successVoid.getCode());
        assertEquals("操作成功", successVoid.getMessage());
        assertNull(successVoid.getData());
        assertNotNull(successVoid.getTimestamp());

        Result<String> successData = Result.success("ok");
        assertEquals(200, successData.getCode());
        assertEquals("操作成功", successData.getMessage());
        assertEquals("ok", successData.getData());

        Result<String> successCustom = Result.success("创建成功", "data");
        assertEquals(200, successCustom.getCode());
        assertEquals("创建成功", successCustom.getMessage());
        assertEquals("data", successCustom.getData());

        Result<Void> errDefault = Result.error("失败");
        assertEquals(500, errDefault.getCode());
        assertEquals("失败", errDefault.getMessage());
        assertNull(errDefault.getData());

        Result<Void> errCustom = Result.error(1001, "库存不足");
        assertEquals(1001, errCustom.getCode());
        assertEquals("库存不足", errCustom.getMessage());

        Result<Void> badRequest = Result.badRequest("参数错误");
        assertEquals(400, badRequest.getCode());
        assertEquals("参数错误", badRequest.getMessage());

        Result<Void> unauthorized = Result.unauthorized("未登录");
        assertEquals(401, unauthorized.getCode());
        assertEquals("未登录", unauthorized.getMessage());

        Result<Void> forbidden = Result.forbidden("禁止访问");
        assertEquals(403, forbidden.getCode());
        assertEquals("禁止访问", forbidden.getMessage());

        Result<Void> notFound = Result.notFound("不存在");
        assertEquals(404, notFound.getCode());
        assertEquals("不存在", notFound.getMessage());

        Result<String> a = new Result<>(200, "m", "d");
        Result<String> b = new Result<>(200, "m", "d");
        Long ts = 1701417600000L;
        a.setTimestamp(ts);
        b.setTimestamp(ts);
        assertEquals(a, b);
        assertEquals(a.hashCode(), b.hashCode());
        assertEquals(a.toString(), b.toString());

        a.setCode(201);
        a.setMessage("x");
        a.setData("y");
        assertEquals(201, a.getCode());
        assertEquals("x", a.getMessage());
        assertEquals("y", a.getData());
    }
}
