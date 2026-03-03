package com.his.controller;

import java.math.BigDecimal;
import java.time.LocalDate;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;

import com.his.config.JwtAuthenticationToken;
import com.his.entity.Department;
import com.his.entity.Doctor;
import com.his.entity.MedicalRecord;
import com.his.entity.Patient;
import com.his.entity.Registration;
import com.his.repository.DepartmentRepository;
import com.his.repository.DoctorRepository;
import com.his.repository.MedicalRecordRepository;
import com.his.repository.PatientRepository;
import com.his.repository.RegistrationRepository;
import com.his.test.base.BaseControllerTest;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Transactional
@DisplayName("病历访问控制集成测试")
class MedicalRecordAccessControlIntegrationTest extends BaseControllerTest {

    @Autowired
    private DepartmentRepository departmentRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private PatientRepository patientRepository;

    @Autowired
    private RegistrationRepository registrationRepository;

    @Autowired
    private MedicalRecordRepository medicalRecordRepository;

    private Long doctorAId;
    private Long doctorBId;
    private Long recordOwnedByDoctorB;

    @BeforeEach
    protected void setUpTest() {
        medicalRecordRepository.deleteAll();
        registrationRepository.deleteAll();
        doctorRepository.deleteAll();
        patientRepository.deleteAll();
        departmentRepository.deleteAll();

        String suffix = String.valueOf(System.currentTimeMillis());

        Department dept = new Department();
        dept.setDeptCode("DEPT" + suffix);
        dept.setName("测试科室" + suffix);
        dept.setStatus((short) 1);
        dept.setIsDeleted((short) 0);
        dept.setSortOrder(1);
        dept = departmentRepository.save(dept);

        Doctor doctorA = new Doctor();
        doctorA.setDoctorNo("DOCA" + suffix);
        doctorA.setName("医生A");
        doctorA.setGender((short) 1);
        doctorA.setTitle("主治医师");
        doctorA.setDepartment(dept);
        doctorA.setStatus((short) 1);
        doctorA.setIsDeleted((short) 0);
        doctorA = doctorRepository.save(doctorA);
        doctorAId = doctorA.getMainId();

        Doctor doctorB = new Doctor();
        doctorB.setDoctorNo("DOCB" + suffix);
        doctorB.setName("医生B");
        doctorB.setGender((short) 1);
        doctorB.setTitle("主治医师");
        doctorB.setDepartment(dept);
        doctorB.setStatus((short) 1);
        doctorB.setIsDeleted((short) 0);
        doctorB = doctorRepository.save(doctorB);
        doctorBId = doctorB.getMainId();

        Patient patient = new Patient();
        patient.setPatientNo("P" + suffix);
        patient.setName("测试患者");
        patient.setGender((short) 1);
        patient.setAge((short) 30);
        patient.setIdCard("110101199001011001");
        patient.setPhone("13800138000");
        patient.setBirthDate(LocalDate.of(1990, 1, 1));
        patient.setAddress("测试地址");
        patient.setIsDeleted((short) 0);
        patient = patientRepository.save(patient);

        Registration reg = new Registration();
        reg.setPatient(patient);
        reg.setDoctor(doctorB);
        reg.setDepartment(dept);
        reg.setRegNo("REG" + suffix);
        reg.setVisitDate(LocalDate.now());
        reg.setVisitType((short) 1);
        reg.setRegistrationFee(BigDecimal.TEN);
        reg.setStatus((short) 0);
        reg.setIsDeleted((short) 0);
        reg = registrationRepository.save(reg);

        MedicalRecord record = new MedicalRecord();
        record.setRegistration(reg);
        record.setPatient(patient);
        record.setDoctor(doctorB);
        record.setRecordNo("MR" + suffix);
        record.setStatus((short) 0);
        record.setIsDeleted((short) 0);
        record = medicalRecordRepository.save(record);
        recordOwnedByDoctorB = record.getMainId();
    }

    @Test
    @DisplayName("医生不能访问其他医生的病历")
    void doctorCannotAccessOthersRecord() throws Exception {
        mockMvc.perform(get("/api/doctor/medical-records/{id}", recordOwnedByDoctorB)
                        .with(authentication(new JwtAuthenticationToken(100L, "doctorA", "DOCTOR", doctorAId))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value(403));
    }

    @Test
    @DisplayName("管理员可以访问任意医生的病历")
    void adminCanAccessAnyRecord() throws Exception {
        mockMvc.perform(get("/api/doctor/medical-records/{id}", recordOwnedByDoctorB)
                        .with(authentication(new JwtAuthenticationToken(1L, "admin", "ADMIN", null))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.mainId").value(recordOwnedByDoctorB));
    }
}
