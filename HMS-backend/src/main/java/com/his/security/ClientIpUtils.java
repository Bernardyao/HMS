package com.his.security;

import jakarta.servlet.http.HttpServletRequest;

public final class ClientIpUtils {
    private ClientIpUtils() {
        throw new IllegalStateException("Utility class");
    }

    public static String getClientIp(HttpServletRequest request) {
        String xff = sanitizeHeader(request.getHeader("X-Forwarded-For"));
        if (xff != null && !xff.isBlank()) {
            int commaIndex = xff.indexOf(',');
            if (commaIndex >= 0) {
                return xff.substring(0, commaIndex).trim();
            }
            return xff.trim();
        }

        String realIp = sanitizeHeader(request.getHeader("X-Real-IP"));
        if (realIp != null && !realIp.isBlank()) {
            return realIp.trim();
        }

        String remote = request.getRemoteAddr();
        return remote != null ? remote : "UNKNOWN";
    }

    private static String sanitizeHeader(String value) {
        if (value == null) {
            return null;
        }
        String sanitized = value.replace("\r", "").replace("\n", "");
        if (sanitized.length() > 200) {
            return sanitized.substring(0, 200);
        }
        return sanitized;
    }
}
