// ============================================================================
// ORGANIZATION SERVICE - API CLIENT
// ============================================================================

const API_BASE_URL = process.env.NEXT_PUBLIC_USER_SERVICE_URL || 'http://localhost:7002';

// ============================================================================
// TYPES
// ============================================================================

export interface OrganizationRequest {
  id: string;
  requesterId: string;
  organizationData: {
    name: string;
    description?: string;
    website?: string;
    industry?: string;
    employeeCount?: number;
    annualRevenue?: number;
    address?: string;
    city?: string;
    country?: string;
    phone?: string;
    email?: string;
  };
  businessType: string;
  requestType: string;
  status: string;
  reviewerId?: string;
  reviewNotes?: string;
  reviewedAt?: string;
  documents: string[];
  businessJustification: string;
  expectedUsers: number;
  createdAt: string;
  updatedAt: string;
  requester?: {
    userId: string;
    firstName?: string;
    lastName?: string;
    displayName?: string;
  };
  reviewer?: {
    userId: string;
    firstName?: string;
    lastName?: string;
    displayName?: string;
  };
}

export interface CreateOrganizationRequest {
  organizationData: {
    name: string;
    slug: string;
    description?: string;
    website?: string;
    industry: string;
    businessType: string;
    sizeCategory: string;
    employeeCount?: number;
    annualRevenue?: number;
    address?: string;
    city?: string;
    country?: string;
    phoneNumber?: string;
    email?: string;
    expectedUsers: number;
    customFields?: Record<string, any>;
  };
  businessJustification: string;
  documents?: string[];
}

export interface BusinessType {
  value: string;
  label: string;
  description: string;
  defaultFeatures: string[];
  maxUsers: number;
  maxTeams: number;
  maxProjects: number;
}

export interface OrganizationServiceResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// ============================================================================
// API HELPER FUNCTIONS
// ============================================================================

const getAuthHeaders = (): HeadersInit => {
  const token = localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token');
  console.log('Auth token from storage:', token ? `Token exists (${token.substring(0, 50)}...)` : 'No token found');
  
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

const handleApiResponse = async <T>(response: Response): Promise<T> => {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ message: 'Network error' }));
    throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
  }
  
  try {
    const data = await response.json();
    console.log('API Response:', data);
    return data;
  } catch (error) {
    console.error('JSON parsing error:', error);
    throw new Error('Invalid JSON response from server');
  }
};

// ============================================================================
// ORGANIZATION REQUEST API
// ============================================================================

export const organizationService = {
  // Create new organization request
  async createRequest(requestData: CreateOrganizationRequest): Promise<{ success: boolean; data: OrganizationRequest }> {
    const response = await fetch(`${API_BASE_URL}/api/organization-requests`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(requestData),
    });
    return handleApiResponse(response);
  },

  // Get user's organization requests
  async getUserRequests(): Promise<{ success: boolean; data: OrganizationRequest[] }> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/organization-requests`, {
        method: 'GET',
        headers: getAuthHeaders(),
      });
      
      const result: any = await handleApiResponse(response);
      console.log('getUserRequests API response:', result);
      
      // Handle backend response structure: { success, data: { requests: [], total, hasMore } }
      if (result.success && result.data && Array.isArray(result.data.requests)) {
        return {
          success: true,
          data: result.data.requests
        };
      }
      
      // Fallback for direct array response
      if (result.success && Array.isArray(result.data)) {
        return {
          success: true,
          data: result.data
        };
      }
      
      console.warn('API returned unexpected data structure:', result.data);
      return { success: true, data: [] };
    } catch (error) {
      console.error('getUserRequests API error:', error);
      return { success: false, data: [] };
    }
  },

  // Get specific request details
  async getRequestById(requestId: string): Promise<{ success: boolean; data: OrganizationRequest }> {
    const response = await fetch(`${API_BASE_URL}/api/organization-requests/${requestId}`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });
    return handleApiResponse(response);
  },

  // Get available business types
  async getBusinessTypes(): Promise<{ success: boolean; data: BusinessType[] }> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/business-types`, {
        method: 'GET',
        headers: getAuthHeaders(),
      });
      
      const result: any = await handleApiResponse(response);
      console.log('getBusinessTypes API response:', result);
      
      // Ensure data is always an array
      if (result.success && !Array.isArray(result.data)) {
        console.warn('Business types API returned non-array data:', result.data);
        return { success: true, data: [] };
      }
      
      return {
        success: result.success || false,
        data: Array.isArray(result.data) ? result.data : []
      };
    } catch (error) {
      console.error('getBusinessTypes API error:', error);
      return { success: false, data: [] };
    }
  },

  // Admin: Get all organization requests for review
  async getAdminRequests(): Promise<{ success: boolean; data: OrganizationRequest[] }> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/organization-requests`, {
        method: 'GET',
        headers: getAuthHeaders(),
      });
      
      const result: any = await handleApiResponse(response);
      console.log('getAdminRequests API response:', result);
      
      // Handle backend response structure: { success, data: { requests: [], total, hasMore } }
      if (result.success && result.data && Array.isArray(result.data.requests)) {
        return {
          success: true,
          data: result.data.requests
        };
      }
      
      // Fallback for direct array response
      if (result.success && Array.isArray(result.data)) {
        return {
          success: true,
          data: result.data
        };
      }
      
      console.warn('Admin requests API returned unexpected data structure:', result.data);
      return { success: true, data: [] };
    } catch (error) {
      console.error('getAdminRequests API error:', error);
      return { success: false, data: [] };
    }
  },

  // Admin: Approve organization request
  async approveRequest(requestId: string, reviewNotes?: string): Promise<{ success: boolean; data: any }> {
    const response = await fetch(`${API_BASE_URL}/api/admin/organization-requests/${requestId}/approve`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ reviewNotes }),
    });
    return handleApiResponse(response);
  },

  // Admin: Reject organization request
  async rejectRequest(requestId: string, reviewNotes: string): Promise<{ success: boolean; data: any }> {
    const response = await fetch(`${API_BASE_URL}/api/admin/organization-requests/${requestId}/reject`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ reviewNotes }),
    });
    return handleApiResponse(response);
  },

  // Admin: Request more information
  async requestMoreInfo(requestId: string, reviewNotes: string): Promise<{ success: boolean; data: any }> {
    const response = await fetch(`${API_BASE_URL}/api/admin/organization-requests/${requestId}/request-info`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ reviewNotes }),
    });
    return handleApiResponse(response);
  },

  // Get current user's organization information
  async getCurrentUserOrganization(): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/users/me/organization`, {
        method: 'GET',
        headers: getAuthHeaders(),
      });
      
      if (response.ok) {
        const result = await handleApiResponse<any>(response);
        return {
          success: true,
          data: result.data
        };
      } else if (response.status === 404) {
        // User doesn't have organization - this is not an error
        return {
          success: true,
          data: null
        };
      } else {
        const errorData = await response.json().catch(() => ({ message: 'Network error' }));
        return {
          success: false,
          error: errorData.message || `HTTP error! status: ${response.status}`
        };
      }
    } catch (error) {
      console.error('Error fetching user organization:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    }
  },

  // Create modification request
  async createModificationRequest(organizationId: string, requestData: {
    organizationData: any;
    businessJustification: string;
    documents?: string[];
  }): Promise<OrganizationServiceResponse<OrganizationRequest>> {
    try {
      const token = localStorage.getItem('auth_token');
      if (!token) {
        throw new Error('Authentication token not found');
      }

      const response = await fetch(`${API_BASE_URL}/api/organization-requests/modify/${organizationId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(requestData)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `HTTP error! status: ${response.status}`);
      }

      return {
        success: true,
        data: data.data,
        message: data.message
      };
      
    } catch (error) {
      console.error('Error creating modification request:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    }
  }
};

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

export const getStatusColor = (status: string): string => {
  switch (status) {
    case 'pending':
      return 'bg-yellow-100 text-yellow-800';
    case 'approved':
      return 'bg-green-100 text-green-800';
    case 'rejected':
      return 'bg-red-100 text-red-800';
    case 'more_info_required':
      return 'bg-blue-100 text-blue-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

export const getStatusLabel = (status: string): string => {
  switch (status) {
    case 'pending':
      return 'Đang chờ duyệt';
    case 'approved':
      return 'Đã phê duyệt';
    case 'rejected':
      return 'Đã từ chối';  
    case 'more_info_required':
      return 'Cần thêm thông tin';
    default:
      return 'Không xác định';
  }
};

export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND'
  }).format(amount);
};

export const formatEmployeeCount = (count: number): string => {
  if (count < 1000) {
    return count.toString();
  } else if (count < 1000000) {
    return `${(count / 1000).toFixed(1)}K`;
  } else {
    return `${(count / 1000000).toFixed(1)}M`;
  }
};