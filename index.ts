import { Elysia } from 'elysia';
import cors from "@elysiajs/cors";
import { staticPlugin } from '@elysiajs/static';
import { sql } from './db';
import { config } from 'dotenv';
import CryptoJS from 'crypto-js';
import jwt from 'jsonwebtoken';
import { existsSync, mkdirSync } from 'fs';

config();

const KEY = process.env.CRYPTO_KEY || '1234567890123456';
const IV = process.env.CRYPTO_IV || '1234567890123456';
const JWT_SECRET = process.env.JWT_SECRET || KEY;

// AES 解密（前端对应）
const decryptAES = (encryptedStr: string): string => {
  try {
    const base64 = CryptoJS.enc.Base64.parse(encryptedStr);
    const src = CryptoJS.enc.Base64.stringify(base64);
    const decrypt = CryptoJS.AES.decrypt(src, CryptoJS.enc.Utf8.parse(KEY), {
      iv: CryptoJS.enc.Utf8.parse(IV),
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.ZeroPadding
    });
    return decrypt.toString(CryptoJS.enc.Utf8).trim();
  } catch (error) {
    console.error('AES解密失败:', error);
    throw new Error('密码解密失败');
  }
};

// 统一密码加密（注册、登录、修改密码共用）
const encryptPwd = (pwd: string) => {
  return CryptoJS.MD5(pwd).toString(CryptoJS.enc.Base64);
};

// JWT 生成
const generateJWT = (payload: any): string => {
  const now = Date.now();
  const jwtPayload = {
    ...payload,
    iat: now,
    exp: now + 1 * 60 * 60 * 1000
  };

  const base64UrlEncode = (str: CryptoJS.lib.WordArray) => {
    return CryptoJS.enc.Base64.stringify(str)
      .replace(/=+$/, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');
  };

  const header = JSON.stringify({ alg: 'HS256', typ: 'JWT' });
  const payloadStr = JSON.stringify(jwtPayload);
  const encodedHeader = base64UrlEncode(CryptoJS.enc.Utf8.parse(header));
  const encodedPayload = base64UrlEncode(CryptoJS.enc.Utf8.parse(payloadStr));
  const beforeSign = `${encodedHeader}.${encodedPayload}`;
  const signature = base64UrlEncode(CryptoJS.HmacSHA256(beforeSign, JWT_SECRET));

  return `${beforeSign}.${signature}`;
};

const app = new Elysia();
app.use(cors({ origin: '*' }));

// 首页
app.get('/', () => Bun.file('./public/index.html'));

// 获取所有学生
app.get('/api/getStudents', async () => {
  const students = await sql`
    SELECT student_id, student_number, name, gender,
      TO_CHAR(birth_date, 'YYYY"年"MM"月"DD"日"') AS birth_date,
      email, phone
    FROM students
  `;
  return { data: students, code: 200 };
});

// 图片目录
const imgDir = './public/UserImgFile';
if (!existsSync(imgDir)) mkdirSync(imgDir, { recursive: true });

// 上传图片
app.post('/api/uploadImage', async ({ request, set }) => {
  try {
    const formData = await request.formData();
    const title = formData.get('title') || '';
    const intro = formData.get('intro') || '';
    const image = formData.get('image');
    const userId = formData.get('user_id');

    if (!userId) {
      set.status = 401;
      return { code: 401, message: '请先登录' };
    }
    if (!image) {
      set.status = 400;
      return { code: 400, message: '请上传图片' };
    }

    const ext = image.name.split('.').pop();
    const fileName = Date.now() + '.' + ext;
    const savePath = `${imgDir}/${fileName}`;
    await Bun.write(savePath, image);

    await sql`
      INSERT INTO user_images (filename, file_path, file_size, file_type, title, intro, user_id)
      VALUES (${image.name}, ${savePath}, ${image.size}, ${image.type}, ${title}, ${intro}, ${userId})
    `;

    return { code: 200, message: '上传成功' };
  } catch (err) {
    console.error(err);
    return { code: 500, message: '上传失败' };
  }
});

// 获取所有图片（带作者名）
app.get('/api/getImages', async () => {
  try {
    const images = await sql`
      SELECT 
        ui.id, ui.filename, ui.file_path, ui.title, ui.intro, ui.upload_time, s.name
      FROM user_images ui
      LEFT JOIN students s ON ui.user_id = s.student_id
      ORDER BY ui.id DESC
    `;
    return { data: images, code: 200 };
  } catch (err) {
    console.error("获取图片失败：", err);
    return { data: [], code: 500, message: "获取图片失败" };
  }
});

// 头像目录
const avatarDir = './public/UserAvatarFile';
if (!existsSync(avatarDir)) mkdirSync(avatarDir, { recursive: true });

// 上传头像
app.post('/api/uploadAvatar', async ({ request, set }) => {
  try {
    const formData = await request.formData();
    const image = formData.get('avatar');
    const userId = formData.get('user_id');

    if (!userId) {
      set.status = 401;
      return { code: 401, message: '请先登录' };
    }
    if (!image) {
      set.status = 400;
      return { code: 400, message: '请选择图片' };
    }

    await sql`
      UPDATE user_avatars
      SET is_active = FALSE
      WHERE student_id = ${userId} AND is_active = TRUE
    `;

    const ext = image.name.split('.').pop();
    const fileName = `avatar_${userId}_${Date.now()}.${ext}`;
    const savePath = `${avatarDir}/${fileName}`;
    await Bun.write(savePath, image);

    await sql`
      INSERT INTO user_avatars (student_id, filename, file_path, is_active)
      VALUES (${userId}, ${fileName}, ${savePath}, TRUE)
    `;

    return { code: 200, message: '头像上传成功' };
  } catch (err) {
    console.error(err);
    return { code: 500, message: '上传失败' };
  }
});

// 获取当前头像
app.get('/api/getUserAvatar/:userId', async ({ params }) => {
  const [avatar] = await sql`
    SELECT file_path FROM user_avatars
    WHERE student_id = ${params.userId} AND is_active = TRUE
  `;
  return { code: 200, data: avatar || null };
});

// 获取单张图片详情
app.get('/api/getImage/:id', async ({ params }) => {
  try {
    const [image] = await sql`
      SELECT ui.id, ui.filename, ui.file_path, ui.title, ui.intro, ui.upload_time, s.name
      FROM user_images ui
      LEFT JOIN students s ON ui.user_id = s.student_id
      WHERE ui.id = ${params.id}
    `;

    if (!image) return { code: 404, message: '图片不存在' };
    return { code: 200, data: image };
  } catch (err) {
    console.error("获取图片详情失败：", err);
    return { code: 500, message: '服务器错误' };
  }
});

// 新增学生
app.post('/api/addStudents', async ({ body }) => {
  const { studentId, name, gender, birthday, email, phone, password, isadmin } = body;
  if (!studentId || !name) return new Response('缺少必要字段', { status: 400 });

  try {
    const encryptedPwd = encryptPwd(password);
    const result = await sql`
      INSERT INTO students (student_number, name, gender, birth_date, email, phone, password, isadmin)
      VALUES (${studentId}, ${name}, ${gender}, ${birthday}, ${email}, ${phone}, ${encryptedPwd}, ${isadmin})
      RETURNING *
    `;
    return { data: result.count, code: 200 };
  } catch (err: any) {
    console.error(err);
    if (err.code === '23505') return { data: {}, code: 409, message: '学号或邮箱已存在' };
    return { data: {}, code: 500, message: '服务器错误' };
  }
});

// 获取单个学生信息
app.get('/api/student/:userId', async ({ params, set }) => {
  try {
    const [user] = await sql`
      SELECT name, gender, birth_date, email, phone
      FROM students WHERE student_id = ${params.userId}
    `;
    if (!user) {
      set.status = 404;
      return { code: 404, message: "用户不存在" };
    }
    return { code: 200, data: user };
  } catch (err) {
    console.error("获取用户信息失败:", err);
    set.status = 500;
    return { code: 500, message: "服务器错误" };
  }
});

// 修改学生信息
app.put('/api/updateStudent/:userId', async ({ params, body, set }) => {
  try {
    const { userId } = params;
    const { name, gender, birth_date, email, phone, password } = body;

    if (password?.trim()) {
      const hashedPwd = encryptPwd(password);
      await sql`
        UPDATE students
        SET name = ${name}, gender = ${gender}, birth_date = ${birth_date}, email = ${email}, phone = ${phone}, password = ${hashedPwd}
        WHERE student_id = ${userId}
      `;
    } else {
      await sql`
        UPDATE students
        SET name = ${name}, gender = ${gender}, birth_date = ${birth_date}, email = ${email}, phone = ${phone}
        WHERE student_id = ${userId}
      `;
    }

    return { code: 200, message: "信息更新成功" };
  } catch (err) {
    console.error("更新失败:", err);
    set.status = 500;
    return { code: 500, message: "更新失败" };
  }
});

// ====================== ✅ 最终修复：登录接口 ======================
app.post('/api/Login', async ({ body, set }) => {
  try {
    const { studentId, password } = body;
    if (!studentId || !password) {
      set.status = 400;
      return { code: 400, message: "缺少学号或密码" };
    }

    // 统一加密
    const encryptedPassword = encryptPwd(password);
    console.log("加密后密码：", encryptedPassword);

    const [student] = await sql`
      SELECT student_id, student_number, name, isadmin
      FROM students
      WHERE student_number = ${studentId} AND password = ${encryptedPassword}
    `;

    if (!student) {
      return { code: 401, message: "学号或密码错误", data: {} };
    }

    const token = generateJWT(student);
    return {
      code: 200,
      data: {
        student: student,
        token: token,
        message: "登录成功"
      }
    };

  } catch (err) {
    console.error("登录异常：", err);
    return { code: 500, message: "服务器错误", data: {} };
  }
});
// ==================================================================

// 高德地图定位获得用户地址
// 高德IP定位接口（可直接复制）
app.get('/api/ip-location', async ({ request, set }) => {
  const key = '014e18fe1e8b9379a2750978c090ff2d';
  const url = `https://restapi.amap.com/v3/ip?key=${key}`;

  try {
    const response = await fetch(url);
    const data = await response.json();
    return {
      code: 200,
      data: data
    };
  } catch (err) {
    console.error('IP定位接口错误：', err);
    set.status = 500;
    return {
      code: 500,
      message: '定位服务异常'
    };
  }
});

// ====================== 日记功能 API ======================

// 创建日记表（首次运行时自动创建）
const createDiaryTable = async () => {
  try {
    await sql`
      CREATE TABLE IF NOT EXISTS diaries (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES students(student_id),
        title VARCHAR(200) NOT NULL,
        content TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_diaries_user_id ON diaries(user_id)`;
    console.log('✅ 日记表检查/创建成功');
  } catch (err) {
    console.error('创建日记表失败:', err);
  }
};
createDiaryTable();

// 获取当前用户的所有日记
app.get('/api/diaries', async ({ request, set }) => {
  try {
    const userId = request.headers.get('X-User-Id');
    if (!userId) {
      set.status = 401;
      return { code: 401, message: '请先登录' };
    }

    const diaries = await sql`
      SELECT id, title, content, TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI:SS') AS created_at,
             TO_CHAR(updated_at, 'YYYY-MM-DD HH24:MI:SS') AS updated_at
      FROM diaries
      WHERE user_id = ${Number(userId)}
      ORDER BY created_at DESC
    `;

    return { code: 200, data: diaries };
  } catch (err) {
    console.error('获取日记失败:', err);
    return { code: 500, message: '服务器错误' };
  }
});

// 获取单篇日记详情
app.get('/api/diaries/:id', async ({ params, request, set }) => {
  try {
    const userId = request.headers.get('X-User-Id');
    if (!userId) {
      set.status = 401;
      return { code: 401, message: '请先登录' };
    }

    const [diary] = await sql`
      SELECT id, title, content, TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI:SS') AS created_at,
             TO_CHAR(updated_at, 'YYYY-MM-DD HH24:MI:SS') AS updated_at
      FROM diaries
      WHERE id = ${Number(params.id)} AND user_id = ${Number(userId)}
    `;

    if (!diary) {
      set.status = 404;
      return { code: 404, message: '日记不存在' };
    }

    return { code: 200, data: diary };
  } catch (err) {
    console.error('获取日记详情失败:', err);
    return { code: 500, message: '服务器错误' };
  }
});

// 添加日记
app.post('/api/diaries', async ({ body, set }) => {
  try {
    console.log('收到日记请求:', body);
    
    let userId, title, content;
    
    // 处理不同的body格式
    if (typeof body === 'string') {
      const parsedBody = JSON.parse(body);
      userId = parsedBody.userId;
      title = parsedBody.title;
      content = parsedBody.content;
    } else {
      userId = body.userId;
      title = body.title;
      content = body.content;
    }
    
    console.log('解析后的数据:', { userId, title, content });

    if (!userId || !title) {
      set.status = 400;
      return { code: 400, message: '缺少必要字段' };
    }

    const [result] = await sql`
      INSERT INTO diaries (user_id, title, content)
      VALUES (${Number(userId)}, ${title}, ${content || ''})
      RETURNING id, title, content, TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI:SS') AS created_at
    `;

    return { code: 200, message: '添加成功', data: result };
  } catch (err) {
    console.error('添加日记失败:', err);
    return { code: 500, message: '服务器错误' };
  }
});

// 更新日记
app.put('/api/diaries/:id', async ({ params, body, set }) => {
  try {
    const { userId, title, content } = body;
    if (!userId || !title) {
      set.status = 400;
      return { code: 400, message: '缺少必要字段' };
    }

    const result = await sql`
      UPDATE diaries
      SET title = ${title}, content = ${content || ''}, updated_at = CURRENT_TIMESTAMP
      WHERE id = ${Number(params.id)} AND user_id = ${Number(userId)}
    `;

    if (result.count === 0) {
      set.status = 404;
      return { code: 404, message: '日记不存在或无权修改' };
    }

    return { code: 200, message: '更新成功' };
  } catch (err) {
    console.error('更新日记失败:', err);
    return { code: 500, message: '服务器错误' };
  }
});

// 删除日记
app.delete('/api/diaries/:id', async ({ params, request, set }) => {
  try {
    const userId = request.headers.get('X-User-Id');
    if (!userId) {
      set.status = 401;
      return { code: 401, message: '请先登录' };
    }

    const result = await sql`
      DELETE FROM diaries
      WHERE id = ${Number(params.id)} AND user_id = ${Number(userId)}
    `;

    if (result.count === 0) {
      set.status = 404;
      return { code: 404, message: '日记不存在或无权删除' };
    }

    return { code: 200, message: '删除成功' };
  } catch (err) {
    console.error('删除日记失败:', err);
    return { code: 500, message: '服务器错误' };
  }
});

// ====================== 日记功能 API 结束 ======================

// 静态文件服务（放在所有API路由之后）
app.use(staticPlugin({ assets: 'public' }));

// 启动服务
app.listen(process.env.PORT || 3000, () => {
  console.log('🦊 Elysia 服务启动于 http://localhost:3000');
});

// 优雅关闭
process.on('SIGINT', () => {
  console.log('\n🛑 服务器已优雅关闭');
  process.exit(0);
});