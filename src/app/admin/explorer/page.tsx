import React from 'react';
import { FolderExplorerClient } from '../../../components/document/FolderExplorerClient';

export const instant = false;

export default function AdminExplorerPage() {
  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#121513] tracking-tight">
          Carpetas
        </h1>
        <p className="mt-1 text-xs text-slate-600">
          Estructura jerárquica de directorios institucionales sincronizada con Dropbox.
        </p>
      </div>

      <FolderExplorerClient />
    </div>
  );
}
