package com.his.arch;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.test.context.ActiveProfiles;

import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("Postgres 标签策略测试")
class PostgresTagPolicyTest {

    @Test
    @DisplayName("使用 integration-test profile 的测试类必须标记 @Tag(\"postgres\")")
    void integrationTestProfileClassesMustBeTaggedPostgres() throws Exception {
        ClassLoader cl = Thread.currentThread().getContextClassLoader();
        PathMatchingResourcePatternResolver resolver = new PathMatchingResourcePatternResolver(cl);

        Resource[] resources = resolver.getResources("classpath*:com/his/**/*.class");
        List<String> offenders = new ArrayList<>();

        for (Resource resource : resources) {
            String url = resource.getURL().toString();
            int idx = url.indexOf("com/his/");
            if (idx < 0) {
                continue;
            }

            String relative = url.substring(idx).replace('/', '.');
            if (!relative.endsWith(".class")) {
                continue;
            }

            String className = relative.substring(0, relative.length() - ".class".length());
            if (className.contains("$")) {
                continue;
            }

            Class<?> clazz;
            try {
                clazz = Class.forName(className, false, cl);
            } catch (Throwable ignored) {
                continue;
            }

            ActiveProfiles ap = findActiveProfiles(clazz);
            if (ap == null) {
                continue;
            }

            if (!Arrays.asList(ap.value()).contains("integration-test")) {
                continue;
            }

            if (!hasPostgresTag(clazz)) {
                offenders.add(clazz.getName());
            }
        }

        assertTrue(offenders.isEmpty(),
                () -> "以下测试类使用了 integration-test profile，但未标记 @Tag(\"postgres\")：\n" + String.join("\n", offenders));
    }

    private static ActiveProfiles findActiveProfiles(Class<?> clazz) {
        Class<?> current = clazz;
        while (current != null && current != Object.class) {
            ActiveProfiles ap = current.getAnnotation(ActiveProfiles.class);
            if (ap != null) {
                return ap;
            }
            current = current.getSuperclass();
        }
        return null;
    }

    private static boolean hasPostgresTag(Class<?> clazz) {
        Class<?> current = clazz;
        while (current != null && current != Object.class) {
            Tag direct = current.getAnnotation(Tag.class);
            if (direct != null && "postgres".equals(direct.value())) {
                return true;
            }

            org.junit.jupiter.api.Tags repeated = current.getAnnotation(org.junit.jupiter.api.Tags.class);
            if (repeated != null) {
                for (Tag t : repeated.value()) {
                    if ("postgres".equals(t.value())) {
                        return true;
                    }
                }
            }

            current = current.getSuperclass();
        }
        return false;
    }
}
