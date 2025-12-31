// api/ocr.js
const OpenApi = require('@alicloud/openapi-client');
const OcrApi = require('@alicloud/ocr-api20210707');
const Util = require('@alicloud/tea-util');
const { PassThrough } = require('stream');

export default async function handler(req, res) {
  // 1. 设置跨域，允许网页访问
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    const { image } = req.body;
    
    // 2. 配置阿里云客户端 (使用环境变量，绝对安全)
    const config = new OpenApi.Config({
      accessKeyId: process.env.ALIYUN_KEY_ID,
      accessKeySecret: process.env.ALIYUN_KEY_SECRET,
      endpoint: 'ocr-api.cn-hangzhou.aliyuncs.com'
    });
    
    const client = new OcrApi.default(config);

    // 3. 将Base64图片转换为流，构建请求
    // 这里的 image 是前端传来的 base64 字符串
    const bodyStream = new PassThrough();
    bodyStream.write(Buffer.from(image, 'base64'));
    bodyStream.end();

    const request = new OcrApi.RecognizeHandwritingRequest({
      body: bodyStream
    });

    const runtime = new Util.RuntimeOptions({});

    // 4. 发送真实请求
    const response = await client.recognizeHandwritingWithOptions(request, runtime);

    // 5. 解析结果
    // 阿里云返回的结构比较深，我们需要提取出 content 字段
    if (response.body && response.body.data) {
      const dataObj = JSON.parse(response.body.data);
      res.json({ success: true, text: dataObj.content });
    } else {
      throw new Error("阿里云未返回有效数据");
    }

  } catch (error) {
    console.error('OCR Error:', error);
    // 如果出错，返回错误信息
    res.status(500).json({ 
      success: false, 
      error: error.message || "OCR识别服务异常" 
    });
  }
}