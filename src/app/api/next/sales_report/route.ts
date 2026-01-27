// app/api/sales-report/route.ts
import { clickhouse } from '@/lib/database/db';
import { NextRequest, NextResponse } from 'next/server';

// CORS headers helper
function corsHeaders(origin: string | null) {
  const allowedOrigins = [
    'http://localhost:3003',
    'http://localhost:3000',
    'https://dms-dev.ramaputrafoods.co.id',
    'https://dms.ramaputrafoods.co.id',
    '*',
    // Tambahkan origin production jika ada
    // 'https://yourdomain.com'
  ];
  
  const corsOrigin = origin && allowedOrigins.includes(origin) ? origin : allowedOrigins[0];
  
  return {
    'Access-Control-Allow-Origin': corsOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Credentials': 'true',
  };
}

// Handle OPTIONS request for CORS preflight
export async function OPTIONS(request: NextRequest) {
  const origin = request.headers.get('origin');
  return NextResponse.json({}, { 
    headers: corsHeaders(origin)
  });
}

export async function GET(request: NextRequest) {
  const origin = request.headers.get('origin');
  
  
  try {
    const { searchParams } = new URL(request.url);
    const region = searchParams.get('region');
    const fromDate = searchParams.get('from_date');
    const toDate = searchParams.get('to_date');
    const branch = searchParams.get('branch')?.toUpperCase();
    const channel = searchParams.get('channel');
    const salesType = searchParams.get('sales_type'); // NEW: Sales Type filter
    const all = searchParams.get('all');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const offset = (page - 1) * limit;
    
    const isInCurrentMovingMonth = (fromDate: string | null, toDate: string | null): boolean => {
      const now = new Date();
      const day = now.getDate();

      let currentYear = now.getFullYear();
      let currentMonth = now.getMonth(); 

      if (day <= 5) {
        currentMonth -= 1;
        if (currentMonth < 0) {
          currentMonth = 11;
          currentYear -= 1;
        }
      }

      const start = new Date(currentYear, currentMonth, 1);
      const end = new Date(currentYear, currentMonth + 1, 5);

      const from = fromDate ? new Date(fromDate) : start;
      const to = toDate ? new Date(toDate) : end;

      return !(to < start || from > end);
    };

    const useCurrentMonthTable = isInCurrentMovingMonth(fromDate, toDate);
    const tableName = 'sales_report_rpd';
    
    console.log('🚀 API Called with params:', {
      fromDate,
      toDate, 
      branch,
      region,
      channel,
      salesType, // NEW: Log sales type
      all,
      page,
      limit,
      tableName, 
      isCurrentMonth: useCurrentMonthTable
    });
    
    let baseWhere = 'WHERE 1 = 1';
    const queryParams: any = {};
    
    if (fromDate) {
      baseWhere += ` AND posting_date >= toDate({fromDate:String})`;
      queryParams.fromDate = fromDate;
    }

    if (toDate) {
      baseWhere += ` AND posting_date <= toDate({toDate:String})`;
      queryParams.toDate = toDate;
    }
    
    if (branch) {
      baseWhere += ` AND branch = {branch:String}`;
      queryParams.branch = branch;  
    }

    if (region) {
      baseWhere += ` AND region = {region:String}`;
      queryParams.region = region;
    }

    if (channel) {
      baseWhere += ` AND channel = {channel:String}`;
      queryParams.channel = channel;
    }

    // NEW: Add Sales Type filter
    if (salesType && salesType !== 'All') {
      baseWhere += ` AND sales_type = {salesType:String}`;
      queryParams.salesType = salesType;
      console.log('🎯 Filtering by Sales Type:', salesType);
    }

    if (all === 'true') {
      console.log('🌟 ALL MODE - Fetching all data without pagination');
      console.log(`📊 Using table: ${tableName}`);
      
      const allQuery = `
        SELECT *
        FROM ${tableName}
        ${baseWhere}
        ORDER BY posting_date DESC, branch
      `;
      
      console.log('🔍 ALL Query:', allQuery);
      console.log('🔍 Query Params:', queryParams);
      
      const result = await clickhouse.query({
        query: allQuery,
        format: 'JSON',
        query_params: queryParams
      });
      
      const { data } = await result.json() as { data: any[] };
      
      console.log('✅ ALL Data fetched:', data.length, 'records');
      
      return NextResponse.json({ 
        data: data,
        total: data.length,
        page: 1,
        limit: -1,
        totalPages: 1,
        isAll: true,
        tableUsed: tableName, 
        filters: {
          fromDate,
          toDate,
          branch,
          region,
          channel,
          salesType // NEW: Include in response
        },
        message: `Fetched all ${data.length} records from ${tableName}${salesType ? ` (Sales Type: ${salesType})` : ''}`
      }, {
        headers: corsHeaders(origin)
      });
      
    } else {
      console.log('📄 PAGINATION MODE - Using pagination');
      console.log(`📊 Using table: ${tableName}`);
      
      const countQuery = `
        SELECT COUNT(*) as total
        FROM ${tableName}
        ${baseWhere}
      `;
      
      const dataQuery = `
        SELECT *
        FROM ${tableName}
        ${baseWhere}
        ORDER BY posting_date DESC, branch
        LIMIT ${limit} OFFSET ${offset}
      `;
      
      console.log('🔍 COUNT Query:', countQuery);
      console.log('🔍 DATA Query:', dataQuery);
      console.log('🔍 Query Params:', queryParams);
      
      const [countResult, dataResult] = await Promise.all([
        clickhouse.query({
          query: countQuery,
          format: 'JSON',
          query_params: queryParams
        }),
        clickhouse.query({
          query: dataQuery,
          format: 'JSON',
          query_params: queryParams
        })
      ]);
      
      const { data: countData } = await countResult.json() as { data: any[] };
      const { data } = await dataResult.json() as { data: any[] };
      
      const total = countData[0]?.total || 0;
      
      console.log('✅ PAGINATION Data fetched:', {
        recordsInPage: data.length,
        totalRecords: total,
        page,
        limit,
        dateRange: fromDate && toDate ? `${fromDate} to ${toDate}` : 'All dates',
        salesType: salesType || 'All',
        tableUsed: tableName
      });
      
      return NextResponse.json({ 
        data: data,
        total: total,
        page: page,
        limit: limit,
        totalPages: Math.ceil(total / limit),
        isAll: false,
        tableUsed: tableName,
        filters: {
          fromDate,
          toDate,
          branch,
          region,
          channel,
          salesType // NEW: Include in response
        },
        message: `Fetched page ${page} with ${data.length} records from ${tableName}${fromDate && toDate ? ` for date range ${fromDate} to ${toDate}` : ''}${salesType ? ` (Sales Type: ${salesType})` : ''}`
      }, {
        headers: corsHeaders(origin)
      });
    }
    
  } catch (error) {
    console.error('💥 API Error:', error);
    
    if (error instanceof Error) {
      console.error('💥 Error message:', error.message);
      console.error('💥 Error stack:', error.stack);
    }
    
    return NextResponse.json({ 
      error: 'Failed to fetch sales report',
      details: error instanceof Error ? error.message : 'Unknown error',
      success: false
    }, { 
      status: 500,
      headers: corsHeaders(origin)
    });
  }
}