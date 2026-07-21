import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const parentDirectory = path.resolve(process.cwd(), '..');

export async function GET() {
  try {
    // Read remote URLs if uploaded
    let remoteUrlsConfig = {};
    try {
      const remoteData = await fs.promises.readFile(path.join(parentDirectory, 'remote_urls.json'), 'utf8');
      remoteUrlsConfig = JSON.parse(remoteData);
    } catch (e) {
      // Ignore if file doesn't exist
    }

    let imageFiles = [];
    if (Object.keys(remoteUrlsConfig).length > 0) {
      // If remote URLs exist, use them as the primary list of images
      imageFiles = Object.keys(remoteUrlsConfig);
    } else {
      // Otherwise fallback to local files
      const files = await fs.promises.readdir(parentDirectory);
      imageFiles = files.filter(file => {
        const ext = path.extname(file).toLowerCase();
        return ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext);
      });
    }

    // Sort naturally by filename (e.g. 1.jpg, 2.jpg, ..., 10.jpg)
    imageFiles.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
    
    // Read angles configuration if it exists
    let anglesConfig = {};
    try {
      const configData = await fs.promises.readFile(path.join(parentDirectory, 'angles.json'), 'utf8');
      anglesConfig = JSON.parse(configData);
    } catch (e) {
      // Ignore if file doesn't exist
    }

    // Read map configuration for hotspots
    let mapConfig = {};
    try {
      const mapData = await fs.promises.readFile(path.join(parentDirectory, 'map.json'), 'utf8');
      mapConfig = JSON.parse(mapData);
    } catch (e) {
      // Ignore if file doesn't exist
    }

    const images = imageFiles.map((img, index) => {
      let hotspots = mapConfig[img] || null;
      
      // Auto-generate linear hotspots if not defined in map.json
      if (!hotspots) {
        hotspots = [];
        if (index > 0) {
          hotspots.push({ yaw: 180, pitch: -10, target: imageFiles[index - 1], text: "Back" });
        }
        if (index < imageFiles.length - 1) {
          hotspots.push({ yaw: 0, pitch: -10, target: imageFiles[index + 1], text: "straight" });
        }
      }

      return {
        name: img,
        url: remoteUrlsConfig[img] || null, // Provide the remote URL if it exists
        yaw: anglesConfig[img]?.yaw ?? 180,
        pitch: anglesConfig[img]?.pitch ?? 10,
        hotspots
      };
    });

    return NextResponse.json({ images });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to read directory' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const { oldName, newName } = await request.json();
    if (!oldName || !newName) {
      return NextResponse.json({ error: 'Missing names' }, { status: 400 });
    }

    const oldPath = path.join(parentDirectory, oldName);
    const newPath = path.join(parentDirectory, newName);

    // Basic security check to ensure it stays in the parent dir
    if (!oldPath.startsWith(parentDirectory) || !newPath.startsWith(parentDirectory)) {
       return NextResponse.json({ error: 'Invalid path' }, { status: 400 });
    }

    await fs.promises.rename(oldPath, newPath);
    return NextResponse.json({ success: true, newName });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to rename file' }, { status: 500 });
  }
}

