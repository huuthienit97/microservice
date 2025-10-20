/**
 * Storage Page Utility Functions
 * Helper functions cho Storage Dashboard
 */

import { FileResponse, FolderResponse } from '@/types/storage';

/**
 * Build breadcrumb navigation từ current folder
 */
export const buildBreadcrumbs = (
  currentFolder: FolderResponse | null,
  folders: FolderResponse[],
  rootLabel: string
): Array<{ id: string | null; name: string }> => {
  const breadcrumbs: Array<{ id: string | null; name: string }> = [];
  
  if (currentFolder) {
    // Build breadcrumb path from current folder path
    const pathParts = currentFolder.path.split('/').filter(Boolean);
    let accumulatedPath = '';
    
    pathParts.forEach((part) => {
      accumulatedPath = accumulatedPath ? `${accumulatedPath}/${part}` : part;
      const folder = folders.find(f => f.path === accumulatedPath);
      if (folder) {
        breadcrumbs.push({
          id: folder.id,
          name: folder.name
        });
      }
    });
  }
  
  // Add root at the beginning
  breadcrumbs.unshift({ id: null, name: rootLabel });
  
  return breadcrumbs;
};

/**
 * Filter and sort files based on search query and sort options
 */
export const filterAndSortFiles = (
  files: FileResponse[],
  searchQuery: string,
  sortBy: 'name' | 'date' | 'size',
  sortOrder: 'asc' | 'desc',
  isAdvancedSearchActive: boolean,
  advancedSearchResults: FileResponse[]
): FileResponse[] => {
  // Use advanced search results if active, otherwise use regular files
  let filteredFiles = isAdvancedSearchActive ? advancedSearchResults : files;
  
  // Apply simple search filter only if not using advanced search
  if (searchQuery && !isAdvancedSearchActive) {
    filteredFiles = files.filter(file => 
      file.originalName.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }
  
  // Apply sorting
  const sorted = [...filteredFiles].sort((a, b) => {
    let comparison = 0;
    
    switch (sortBy) {
      case 'name':
        comparison = a.originalName.localeCompare(b.originalName);
        break;
      case 'date':
        comparison = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        break;
      case 'size':
        comparison = b.size - a.size;
        break;
    }
    
    return sortOrder === 'asc' ? -comparison : comparison;
  });
  
  return sorted;
};

/**
 * Filter folders by search query
 */
export const filterFolders = (
  folders: FolderResponse[],
  searchQuery: string
): FolderResponse[] => {
  if (!searchQuery) return folders;
  
  return folders.filter(folder => 
    folder.name.toLowerCase().includes(searchQuery.toLowerCase())
  );
};

