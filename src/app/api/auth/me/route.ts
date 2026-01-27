import { NextRequest, NextResponse } from 'next/server';
import API_CONFIG from '@/lib/config/api-config';

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('auth-token')?.value || 
                  request.cookies.get('token')?.value || 
                  request.cookies.get('access_token')?.value;

    if (!token) {
      return NextResponse.json(
        { error: 'No authentication token found' },
        { status: 401 }
      );
    } 

    const response = await fetch(`${API_CONFIG.BASE_URL}/api/auth/me`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.text();
      return NextResponse.json(
        { error: 'Failed to fetch user data', details: errorData },
        { status: response.status }
      );
    }

    const apiData = await response.json();
    
    const formattedResponse = {
      user: {
        id: apiData.data?.id || apiData.id,
        username: apiData.data?.username || apiData.username,
        name: apiData.data?.name || apiData.data?.full_name || apiData.username,
        role: apiData.data?.role || 'user'
      }
    };

    return NextResponse.json(formattedResponse);

  } catch (error) {
    console.error('Error in /api/auth/me:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}