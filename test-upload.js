const fs = require('fs');
const path = require('path');

async function testUpload() {
    try {
        const filePath = 'c:/Users/Lenovo/Desktop/362/1.jpg';
        const formData = new FormData();
        const fileData = new Blob([fs.readFileSync(filePath)], { type: 'image/jpeg' });
        formData.append('file', fileData, '1.jpg');

        const response = await fetch('https://cd26-2405-201-3001-9808-80f6-736e-6505-83c7.ngrok-free.app/duniyape/estate-file', {
            method: 'POST',
            body: formData,
        });

        const text = await response.text();
        console.log('Status:', response.status);
        console.log('Response:', text);
    } catch (e) {
        console.error(e);
    }
}

testUpload();
