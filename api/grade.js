// api/grade.js
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    const { prompt } = req.body;
    
    // 使用 SiliconFlow 的 DeepSeek-V3 模型
    const response = await fetch('https://api.siliconflow.cn/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.SILICONFLOW_KEY}`, // 从环境变量读取Key
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'deepseek-ai/DeepSeek-V3', // 切换为 DeepSeek V3
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
        max_tokens: 2000, // DeepSeek 支持更长的输出
        response_format: { type: 'json_object' }
      })
    });
    
    const result = await response.json();
    
    // 检查是否有错误
    if (!response.ok) {
        throw new Error(result.message || JSON.stringify(result));
    }

    res.json({ success: true, data: result });
    
  } catch (error) {
    console.error('AI Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
}