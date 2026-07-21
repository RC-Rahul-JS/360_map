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
    
    try {
      const formData = new FormData();
      const fileBuffer = fs.readFileSync(filePath);
      const fileBlob = new Blob([fileBuffer], { type: 'image/jpeg' });
      
      // Some APIs expect the field to be named "file", others might expect "image".
      // We will try "file" first, and also send "image" just in case.
      formData.append('file', fileBlob, file);
      formData.append('image', fileBlob, file);
      formData.append('upload', fileBlob, file);

      const response = await fetch('https://cd26-2405-201-3001-9808-80f6-736e-6505-83c7.ngrok-free.app/duniyape/aws/estate-file', {
        method: 'POST',
        body: formData
      });

      const text = await response.text();
      console.log(`Response for ${file}:`, text);
      
      let url = null;
      try {
        const json = JSON.parse(text);
        url = json.url || json.fileUrl || json.path || json.imageUrl || (json.data && json.data.url) || text;
      } catch (e) {
        url = text.trim();
      }
      
      // If we got an error, we shouldn't save it as a URL
      if (url.includes('error') || text.includes('error')) {
         console.error(`Error uploading ${file}, URL not updated.`);
      } else {
         results[file] = url;
      }
      
      fs.writeFileSync(path.join(dir, 'remote_urls.json'), JSON.stringify(results, null, 2));

    } catch (e) {
      console.error(`Failed to upload ${file}:`, e.message);
    }
  }
  
  console.log('Finished uploading all images. Results saved to remote_urls.json');
}

uploadImages();
