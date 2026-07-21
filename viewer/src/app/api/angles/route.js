import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const parentDirectory = path.resolve(process.cwd(), '..');
const anglesFile = path.join(parentDirectory, 'angles.json');

export async function POST(request) {
  try {
    const { name, yaw, pitch, hfov } = await request.json();
    if (!name) {
      return NextResponse.json({ error: 'Missing image name' }, { status: 400 });
    }

    let config = {};
    try {
      const data = await fs.promises.readFile(anglesFile, 'utf8');
      config = JSON.parse(data);
    } catch (e) {
      // File doesn't exist or is invalid, start fresh
    }

    config[name] = { yaw, pitch, hfov };
    await fs.promises.writeFile(anglesFile, JSON.stringify(config, null, 2), 'utf8');
    
    return NextResponse.json({ success: true, name, yaw, pitch, hfov });
  } catch (error) {
    console.error('Failed to save angle:', error);
    return NextResponse.json({ error: 'Failed to save angle' }, { status: 500 });
  }
}
