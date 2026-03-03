import { describe, expect, it } from 'vitest';
import {
  adaptNurseRegistrationList,
  adaptNurseRegistrationVO,
  adaptPatientSearchList,
  adaptRegistrationDetail,
  adaptRegistrationList,
  adaptRegistrationVO,
} from './adapters';

describe('shared api adapters', () => {
  it('adaptNurseRegistrationVO 应兼容字段名并映射 genderDesc', () => {
    const vo = adaptNurseRegistrationVO({
      registrationId: 10,
      patientGender: 1,
      patientAge: 30,
      departmentId: 2,
      departmentName: '内科',
      statusName: '待诊',
      visitTypeName: '初诊',
    });

    expect(vo.id).toBe(10);
    expect(vo.genderDesc).toBe('男');
    expect(vo.age).toBe(30);
    expect(vo.deptId).toBe(2);
    expect(vo.deptName).toBe('内科');
    expect(vo.statusDesc).toBe('待诊');
    expect(vo.visitTypeDesc).toBe('初诊');
  });

  it('adaptNurseRegistrationVO 在 genderDesc 已是字符串时应直接使用', () => {
    const vo = adaptNurseRegistrationVO({ id: 1, genderDesc: '未知' });
    expect(vo.genderDesc).toBe('未知');
  });

  it('adaptNurseRegistrationList 在非数组输入时返回空数组', () => {
    expect(adaptNurseRegistrationList(null)).toEqual([]);
    expect(adaptNurseRegistrationList({})).toEqual([]);
  });

  it('adaptRegistrationVO 应兼容字段名', () => {
    const vo = adaptRegistrationVO({
      registrationId: 1,
      departmentId: 2,
      departmentName: '外科',
      statusName: '完成',
    });
    expect(vo.id).toBe(1);
    expect(vo.deptId).toBe(2);
    expect(vo.deptName).toBe('外科');
    expect(vo.statusDesc).toBe('完成');
  });

  it('adaptRegistrationList 在非数组输入时返回空数组', () => {
    expect(adaptRegistrationList(undefined)).toEqual([]);
  });

  it('adaptPatientSearchList 应适配数组', () => {
    const list = adaptPatientSearchList([
      {
        patientId: 1,
        patientNo: 'P1',
        name: '张三',
        gender: 1,
        age: 20,
        phone: '1',
        idCard: '2',
      },
    ]);
    expect(list).toHaveLength(1);
    expect(list[0].patientNo).toBe('P1');
  });

  it('adaptRegistrationDetail 应补齐描述字段并兼容替代字段', () => {
    const detail = adaptRegistrationDetail({
      registrationId: 2,
      gender: 0,
      visitType: 2,
      scheduledDate: '2026-02-11',
      regFee: 10,
      paymentMethod: 3,
      createdAt: 'c',
      updatedAt: 'u',
    });

    expect(detail.id).toBe(2);
    expect(detail.genderDesc).toBe('女');
    expect(detail.visitTypeDesc).toBe('复诊');
    expect(detail.visitDate).toBe('2026-02-11');
    expect(detail.paymentMethodDesc).toBe('微信');
    expect(detail.createTime).toBe('c');
    expect(detail.updateTime).toBe('u');
    expect(detail.registrationFee).toBe(10);
  });

  it('adaptRegistrationDetail 在缺省字段下应使用默认值', () => {
    const detail = adaptRegistrationDetail({});
    expect(detail.genderDesc).toBe('未知');
    expect(detail.visitTypeDesc).toBe('初诊');
    expect(detail.paymentMethodDesc).toBeUndefined();
  });
});
