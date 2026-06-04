// scripts/init-db.ts
import {sql} from './db';

async function initDatabase() {
  try {
    // 删除旧表（谨慎！仅开发用）
    await sql`DROP TABLE IF EXISTS students CASCADE`;
    // 创建新表
    await sql`
      CREATE TABLE students (
        student_id SERIAL PRIMARY KEY,
        student_number VARCHAR(20) UNIQUE NOT NULL,
        name VARCHAR(100) NOT NULL,
        gender CHAR(1) CHECK (gender IN ('M', 'F', 'O')),
        birth_date DATE,
        email VARCHAR(150) UNIQUE,
        phone VARCHAR(20),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;
    // 创建索引
    await sql`CREATE INDEX idx_students_number ON students(student_number)`;

    // 插入示例数据
    await sql`
      INSERT INTO students (student_number, name, gender, birth_date, email, phone)
      VALUES 
        ('S2024001', '张伟', 'M', '2005-03-12', 'zhangwei@example.com', '13800138001'),
        ('S2024002', '李娜', 'F', '2004-11-25', 'lina@example.com', '13800138002'),
        ('S2024003', '王强', 'M', '2005-07-30', 'wangqiang@example.com', '13800138003'),
        ('S2024004', '赵敏', 'F', '2004-09-18', 'zhaomin@example.com', '13800138004')
    `;

    console.log('✅ 数据库初始化成功！');
  } catch (err) {
    console.error('❌ 初始化失败:', err);
  } finally {
    await sql.end(); // 关闭连接
  }
}

initDatabase();