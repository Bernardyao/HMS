package com.his.security;

import java.lang.reflect.Constructor;
import java.lang.reflect.InvocationTargetException;

import jakarta.servlet.http.HttpServletRequest;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@DisplayName("ClientIpUtils 测试")
class ClientIpUtilsTest {

    @Test
    @DisplayName("应该拒绝实例化工具类")
    void shouldNotAllowInstantiation() throws Exception {
        Constructor<ClientIpUtils> ctor = ClientIpUtils.class.getDeclaredConstructor();
        ctor.setAccessible(true);

        InvocationTargetException ex = assertThrows(InvocationTargetException.class, ctor::newInstance);
        assertInstanceOf(IllegalStateException.class, ex.getCause());
    }

    @Test
    @DisplayName("应优先使用X-Forwarded-For第一个IP")
    void shouldPreferFirstXForwardedForIp() {
        HttpServletRequest request = mock(HttpServletRequest.class);
        when(request.getHeader("X-Forwarded-For")).thenReturn(" 1.1.1.1, 2.2.2.2 ");

        assertEquals("1.1.1.1", ClientIpUtils.getClientIp(request));
    }

    @Test
    @DisplayName("应清理Header中的换行并处理单IP")
    void shouldSanitizeHeaderNewlines() {
        HttpServletRequest request = mock(HttpServletRequest.class);
        when(request.getHeader("X-Forwarded-For")).thenReturn("3.3.3.3\r\n");

        assertEquals("3.3.3.3", ClientIpUtils.getClientIp(request));
    }

    @Test
    @DisplayName("X-Forwarded-For为空时应使用X-Real-IP")
    void shouldFallbackToXRealIp() {
        HttpServletRequest request = mock(HttpServletRequest.class);
        when(request.getHeader("X-Forwarded-For")).thenReturn("   ");
        when(request.getHeader("X-Real-IP")).thenReturn(" 4.4.4.4 ");

        assertEquals("4.4.4.4", ClientIpUtils.getClientIp(request));
    }

    @Test
    @DisplayName("均不可用时应回退到remoteAddr或UNKNOWN")
    void shouldFallbackToRemoteAddrOrUnknown() {
        HttpServletRequest request = mock(HttpServletRequest.class);
        when(request.getHeader("X-Forwarded-For")).thenReturn(null);
        when(request.getHeader("X-Real-IP")).thenReturn(null);
        when(request.getRemoteAddr()).thenReturn(null);

        assertEquals("UNKNOWN", ClientIpUtils.getClientIp(request));
    }

    @Test
    @DisplayName("remoteAddr存在时应返回remoteAddr")
    void shouldReturnRemoteAddrWhenAvailable() {
        HttpServletRequest request = mock(HttpServletRequest.class);
        when(request.getHeader("X-Forwarded-For")).thenReturn(null);
        when(request.getHeader("X-Real-IP")).thenReturn(null);
        when(request.getRemoteAddr()).thenReturn("5.5.5.5");

        assertEquals("5.5.5.5", ClientIpUtils.getClientIp(request));
    }

    @Test
    @DisplayName("X-Real-IP为空白时应继续回退")
    void shouldSkipBlankXRealIp() {
        HttpServletRequest request = mock(HttpServletRequest.class);
        when(request.getHeader("X-Forwarded-For")).thenReturn(null);
        when(request.getHeader("X-Real-IP")).thenReturn("   ");
        when(request.getRemoteAddr()).thenReturn("6.6.6.6");

        assertEquals("6.6.6.6", ClientIpUtils.getClientIp(request));
    }

    @Test
    @DisplayName("应截断超长Header")
    void shouldTruncateVeryLongHeader() {
        String longHeader = "A".repeat(250);
        HttpServletRequest request = mock(HttpServletRequest.class);
        when(request.getHeader("X-Forwarded-For")).thenReturn(longHeader);

        String ip = ClientIpUtils.getClientIp(request);
        assertEquals(200, ip.length());
    }
}
