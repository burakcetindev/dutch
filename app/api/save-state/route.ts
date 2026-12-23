import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import { checkWrite, apiError } from '@/lib/api';
import { vocabularyRepository } from '@/lib/repository';
import { createBackup } from '@/lib/backup';

export async function POST(request: NextRequest) {
  try {
    checkWrite(request);
    const words = await vocabularyRepository.all();
    const directories = [process.env.BACKUP_DIR || path.join(process.cwd(), 'input')];
    if (process.env.BACKUP_MIRROR_DIR) directories.push(process.env.BACKUP_MIRROR_DIR);
    const backupFiles = await createBackup(words, directories);
    return NextResponse.json({
      success: true,
      saved: words.length,
      backupFiles,
      message: `Backed up ${words.length} words. Previous snapshots retained.`,
    });
  } catch (error) {
    return apiError(error);
  }
}
