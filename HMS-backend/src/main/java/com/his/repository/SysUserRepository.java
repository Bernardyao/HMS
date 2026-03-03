package com.his.repository;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.his.entity.SysUser;

/**
 * 系统用户Repository
 */
@Repository
public interface SysUserRepository extends JpaRepository<SysUser, Long> {

    /**
     * 根据用户名查询用户
     *
     * @param username 用户名
     * @return 用户信息
     */
    Optional<SysUser> findByUsername(String username);

    /**
     * 检查用户名是否存在
     *
     * @param username 用户名
     * @return 是否存在
     */
    boolean existsByUsername(String username);

    /**
     * 根据角色查询用户（分页）
     *
     * @param role 角色
     * @param pageable 分页参数
     * @return 用户分页列表
     */
    Page<SysUser> findByRole(String role, Pageable pageable);

    /**
     * 根据状态查询用户（分页）
     *
     * @param status 状态
     * @param pageable 分页参数
     * @return 用户分页列表
     */
    Page<SysUser> findByStatus(Short status, Pageable pageable);

    /**
     * 根据用户名模糊查询（分页）
     *
     * @param username 用户名
     * @param pageable 分页参数
     * @return 用户分页列表
     */
    Page<SysUser> findByUsernameContaining(String username, Pageable pageable);
}
