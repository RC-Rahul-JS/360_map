const fs = require('fs');
const path = require('path');

async function uploadImages() {
  const dir = __dirname;
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.jpg') || f.endsWith('.jpeg') || f.endsWith('.png') || f.endsWith('.webp'));
  
  const results = {};
  console.log(`Found ${files.length} images to upload.`);

  for (const file of files) {
    console.log(`Uploading ${file}...`);
    const filePath = path.join(dir, file);
    
    // We construct the multipart/form-data payload manually to be compatible with older Node versions
    // without relying on the global FormData which was added in Node 18.
    const boundary = '----WebKitFormBoundary7MA4YWxkTrZu0gW';
    
    let content = '';
    content += `--${boundary}\r\n`;
    content += `Content-Disposition: form-data; name="file"; filename="${file}"\r\n`;
    content += `Content-Type: image/jpeg\r\n\r\n`;
    
    const fileData = fs.readFileSync(filePath);
    
    const footer = `\r\n--${boundary}--\r\n`;
    
    const payload = Buffer.concat([
      Buffer.from(content, 'utf8'),
      fileData,
      Buffer.from(footer, 'utf8')
    ]);

    try {
      const response = await fetch('https://cd26-2405-201-3001-9808-80f6-736e-6505-83c7.ngrok-free.app/duniyape/estate-file', {
        method: 'POST',
        headers: {
          'Content-Type': `multipart/form-data; boundary=${boundary}`,
          'Content-Length': payload.length
        },
        body: payload
      });

      const text = await response.text();
      console.log(`Response for ${file}:`, text);
      
      let url = null;
      try {
        const json = JSON.parse(text);
        // Try to guess where the URL might be
        url = json.url || json.fileUrl || json.path || json.imageUrl || (json.data && json.data.url) || text;
      } catch (e) {
        // If not JSON, it might just be a raw string URL
        url = text.trim();
      }
      
      results[file] = url;
      
      // Save progressively in case it crashes
      fs.writeFileSync(path.join(dir, 'remote_urls.json'), JSON.stringify(results, null, 2));

    } catch (e) {
      console.error(`Failed to upload ${file}:`, e.message);
    }
  }
  
  console.log('Finished uploading all images. Results saved to remote_urls.json');
}

uploadImages();
