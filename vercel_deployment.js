// vercel.json - Vercel配置文件
{
  "functions": {
    "api/**/*.js": {
      "memory": 1024,
      "maxDuration": 10
    }
  },
  "env": {
    "ALIYUN_KEY_ID": "@aliyun_key_id",
    "ALIYUN_KEY_SECRET": "@aliyun_key_secret",
    "SILICONFLOW_KEY": "@siliconflow_key"
  }
}

// api/ocr.js - OCR代理API
const crypto = require('crypto');

export default async function handler(req, res) {
  // 设置CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const { image } = req.body;
    
    // 调用阿里云OCR
    const timestamp = new Date().toISOString();
    const nonce = crypto.randomBytes(16).toString('hex');
    
    // 构建签名（阿里云签名算法）
    const signature = generateSignature({
      accessKeyId: process.env.ALIYUN_KEY_ID,
      accessKeySecret: process.env.ALIYUN_KEY_SECRET,
      timestamp,
      nonce
    });
    
    const formData = new FormData();
    const blob = Buffer.from(image, 'base64');
    formData.append('body', blob);
    
    const response = await fetch('https://ocr-api.cn-hangzhou.aliyuncs.com/', {
      method: 'POST',
      headers: {
        'Authorization': signature,
        'X-Acs-Action': 'RecognizeHandwriting',
        'X-Acs-Version': '2021-07-07',
        'X-Acs-Date': timestamp,
        'X-Acs-Signature-Nonce': nonce
      },
      body: formData
    });
    
    const result = await response.json();
    
    if (result.Code) {
      throw new Error(result.Message);
    }
    
    const data = JSON.parse(result.Data);
    res.json({ success: true, text: data.content });
    
  } catch (error) {
    console.error('OCR Error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
}

function generateSignature(params) {
  // 阿里云签名算法实现
  // 参考：https://help.aliyun.com/document_detail/315526.html
  const { accessKeyId, accessKeySecret, timestamp, nonce } = params;
  
  const stringToSign = [
    'POST',
    '/',
    '',
    `X-Acs-Action=RecognizeHandwriting`,
    `X-Acs-Date=${timestamp}`,
    `X-Acs-Signature-Nonce=${nonce}`,
    `X-Acs-Version=2021-07-07`
  ].join('\n');
  
  const hmac = crypto.createHmac('sha256', accessKeySecret);
  hmac.update(stringToSign);
  const signature = hmac.digest('base64');
  
  return `ACS3-HMAC-SHA256 Credential=${accessKeyId},Signature=${signature}`;
}

// api/grade.js - AI评分代理API
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const { prompt } = req.body;
    
    const response = await fetch('https://api.siliconflow.cn/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.SILICONFLOW_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'Pro/Qwen/Qwen2.5-7B-Instruct',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
        max_tokens: 1000,
        response_format: { type: 'json_object' }
      })
    });
    
    const result = await response.json();
    res.json({ success: true, data: result });
    
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
}

// package.json
{
  "name": "exam-grading-system",
  "version": "1.0.0",
  "dependencies": {
    "form-data": "^4.0.0"
  }
}