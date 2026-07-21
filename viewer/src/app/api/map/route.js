import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const parentDirectory = path.resolve(process.cwd(), '..');
const mapFile = path.join(parentDirectory, 'map.json');

// GET the full map
export async function GET() {
  try {
    const data = await fs.promises.readFile(mapFile, 'utf8');
    return NextResponse.json(JSON.parse(data));
  } catch {
    return NextResponse.json({});
  }
}

// PUT – save/update hotspots for a single image
export async function PUT(request) {
  try {
    const { imageName, hotspots } = await request.json();
    if (!imageName) return NextResponse.json({ error: 'Missing imageName' }, { status: 400 });

    let config = {};
    try {
      const data = await fs.promises.readFile(mapFile, 'utf8');
      config = JSON.parse(data);
    } catch {}

    config[imageName] = hotspots;
    await fs.promises.writeFile(mapFile, JSON.stringify(config, null, 2), 'utf8');
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to save map' }, { status: 500 });
  }
}
