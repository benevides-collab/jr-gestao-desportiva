type ChecklistDocument = {
  documentTypeId: string;
  filePath: string | null;
  replacedByDocumentId?: string | null;
};

// Recebe os documentos na ordem do histórico (mais recentes primeiro).
export function groupChecklistDocuments<T extends ChecklistDocument>(documents: T[]) {
  const groups = new Map<string, { document: T; files: T[] }>();
  for (const document of documents) {
    if (document.replacedByDocumentId) continue;
    const group = groups.get(document.documentTypeId);
    if (!group) {
      groups.set(document.documentTypeId, {
        document,
        files: document.filePath ? [document] : [],
      });
    } else if (document.filePath) {
      if (!group.document.filePath) group.document = document;
      group.files.push(document);
    }
  }
  return groups;
}
