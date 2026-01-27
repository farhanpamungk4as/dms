import { NextRequest, NextResponse } from 'next/server';
import { clickhouse } from '@/lib/database/db';

// CORS Configuration
function corsHeaders(origin: string | null) {
  const allowedOrigins = [
    'http://localhost:3003',
    'http://localhost:3000',
    'https://dms-dev.ramaputrafoods.co.id',
    'https://dms.ramaputrafoods.co.id',
  ];
  
  const corsOrigin = origin && allowedOrigins.includes(origin) ? origin : allowedOrigins[0];
  
  return {
    'Access-Control-Allow-Origin': corsOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Credentials': 'true',
  };
}

// Interface untuk response data
interface SalesmanPerformanceReport {
  no_pjp: string;
  posting_date: string;
  region: string;
  branch: string | null;
  salesman: string;
  sales_person_name: string;
  no_cust: string;
  customer_name: string;
  channel: string;
  segment: string;
  no_order_reason: string;
  remark: string;
  latitude: string;
  longitude: string;
  order_id: string;
  external_id: string;
  total_amount: number;
  check_in: string | null;
  check_out: string | null;
}

interface ApiResponse {
  data: SalesmanPerformanceReport[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  message: string;
  filters: {
    from_date: string;
    to_date: string;
    region?: string;
    branch?: string;
  };
}

interface FilterOptionsResponse {
  success: boolean;
  data: {
    regions: string[];
    branches: string[];
  };
}

export async function GET(request: NextRequest) {
  const origin = request.headers.get('origin');
  
  try {
    const { searchParams } = new URL(request.url);
    const endpoint = searchParams.get('endpoint');

    // ========================================
    // ENDPOINT: GET FILTER OPTIONS
    // ========================================
    if (endpoint === 'filter-options') {
      try {
        const fromDate = searchParams.get('from_date');
        const toDate = searchParams.get('to_date');

        // Validasi required parameters
        if (!fromDate || !toDate) {
          return NextResponse.json(
            {
              success: false,
              message: 'from_date and to_date are required parameters',
            },
            { 
              status: 400,
              headers: corsHeaders(origin)
            }
          );
        }

        // Validasi format date (YYYY-MM-DD)
        const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
        if (!dateRegex.test(fromDate) || !dateRegex.test(toDate)) {
          return NextResponse.json(
            {
              success: false,
              message: 'Invalid date format. Use YYYY-MM-DD',
            },
            { 
              status: 400,
              headers: corsHeaders(origin)
            }
          );
        }

        // Query untuk mendapatkan unique regions dan branches
        const filterQuery = `
          SELECT
            groupArray(DISTINCT b.region) as regions,
            groupArray(DISTINCT CASE WHEN ur.branch = 'None' THEN NULL ELSE UPPER(ur.branch) END) as branches
          FROM permanent_journey_plans pjp
          LEFT JOIN users_rpd ur 
            ON ur.sales_code = pjp.salesman
          LEFT JOIN branch b
            ON b.branch = UPPER(ur.branch)
          LEFT JOIN permanent_journey_plan_stops pjps
            ON pjps.parent = pjp.name 
            AND pjps.deleted_at IS NULL
          LEFT JOIN permanent_journey_plan_calls pjpc 
            ON pjpc.parent_stop = pjps.name 
            AND pjpc.deleted_at IS NULL
          WHERE pjp.deleted_at IS NULL
            AND ur.user_type = 'Sales'
            AND pjp.posting_date BETWEEN '${fromDate}' AND '${toDate}'
        `;

        const result = await clickhouse.query({ 
          query: filterQuery, 
          format: 'JSONEachRow' 
        });
        
        const data = (await result.json()) as Array<{
          regions: string[];
          branches: (string | null)[];
        }>;
        
        const filterOptions = data[0] || { regions: [], branches: [] };

        // Remove null values, empty strings, and sort
        const regions = (filterOptions.regions || [])
          .filter((r: string) => r !== null && r !== '' && r !== undefined)
          .sort();
        
        const branches = (filterOptions.branches || [])
          .filter((b: string | null): b is string => b !== null && b !== '' && b !== undefined)
          .sort();

        const response: FilterOptionsResponse = {
          success: true,
          data: {
            regions,
            branches
          }
        };

        return NextResponse.json(response, { 
          status: 200,
          headers: corsHeaders(origin)
        });

      } catch (error) {
        console.error('Error fetching filter options:', error);
        return NextResponse.json(
          {
            success: false,
            message: 'Internal server error',
            error: error instanceof Error ? error.message : 'Unknown error',
          },
          { 
            status: 500,
            headers: corsHeaders(origin)
          }
        );
      }
    }

    // ========================================
    // ENDPOINT: GET REPORT DATA (DEFAULT)
    // ========================================
    
    // Parse query parameters
    const fromDate = searchParams.get('from_date');
    const toDate = searchParams.get('to_date');
    const region = searchParams.get('region');
    const branch = searchParams.get('branch');
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '10', 10);

    // Validasi required parameters
    if (!fromDate || !toDate) {
      return NextResponse.json(
        {
          success: false,
          message: 'from_date and to_date are required parameters',
        },
        { 
          status: 400,
          headers: corsHeaders(origin)
        }
      );
    }

    // Validasi format date (YYYY-MM-DD)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(fromDate) || !dateRegex.test(toDate)) {
      return NextResponse.json(
        {
          success: false,
          message: 'Invalid date format. Use YYYY-MM-DD',
        },
        { 
          status: 400,
          headers: corsHeaders(origin)
        }
      );
    }

    // Calculate offset for pagination
    const offset = (page - 1) * limit;

    // Build WHERE clause dynamically
    let whereConditions = [
      'pjp.deleted_at IS NULL',
      "ur.user_type = 'Sales'",
      `pjp.posting_date BETWEEN '${fromDate}' AND '${toDate}'`,
    ];

    // Add optional filters
    if (region && region !== 'All Regions') {
      whereConditions.push(`b.region = '${region}'`);
    }

    if (branch && branch !== 'All Branches') {
      whereConditions.push(`ur.branch = '${branch}'`);
    }

    const whereClause = whereConditions.join(' AND ');

    // Query untuk mendapatkan total count
    const countQuery = `
      SELECT COUNT(DISTINCT pjpc.name) as total
      FROM permanent_journey_plans pjp
      LEFT JOIN users_rpd ur 
        ON ur.sales_code = pjp.salesman
      LEFT JOIN permanent_journey_plan_stops pjps
        ON pjps.parent = pjp.name 
        AND pjps.deleted_at IS NULL
      LEFT JOIN permanent_journey_plan_calls pjpc 
        ON pjpc.parent_stop = pjps.name 
        AND pjpc.deleted_at IS NULL
      LEFT JOIN branch b
        ON b.branch = UPPER(ur.branch)
      LEFT JOIN sales_order_rpd so 
        ON toInt64OrNull(so.name) = pjpc.order_id 
      LEFT JOIN customer cust
        ON cust.customer_mapping = pjps.cust_erp 
      WHERE ${whereClause}
    `;

    // Query untuk mendapatkan data dengan pagination
    const dataQuery = `
      SELECT
        DISTINCT
        pjp.code AS no_pjp,
        pjp.posting_date AS posting_date,
        b.region AS region,
        CASE
          WHEN ur.branch = 'None'
          THEN NULL
          ELSE UPPER(ur.branch)
        END AS branch,
        pjp.salesman,
        pjp.sales_person_name,
        pjps.cust_erp AS no_cust,
        pjps.customer_name,
        cust.channel,
        cust.segment,
        pjpc.no_order_reason,
        pjpc.remark AS remark,
        pjpc.latitude,
        pjpc.longitude,
        pjpc.order_id,
        so.external_id,
        so.total_amount,
        CASE
          WHEN pjpc.check_in = '1970-01-01 07:00:00'
          THEN NULL
          ELSE pjpc.check_in
        END AS check_in,
        CASE
          WHEN pjpc.check_out = '1970-01-01 07:00:00'
          THEN NULL
          ELSE pjpc.check_out
        END AS check_out
      FROM permanent_journey_plans pjp
      LEFT JOIN users_rpd ur 
        ON ur.sales_code = pjp.salesman
      LEFT JOIN permanent_journey_plan_stops pjps
        ON pjps.parent = pjp.name 
        AND pjps.deleted_at IS NULL
      LEFT JOIN permanent_journey_plan_calls pjpc 
        ON pjpc.parent_stop = pjps.name 
        AND pjpc.deleted_at IS NULL
      LEFT JOIN branch b
        ON b.branch = UPPER(ur.branch)
      LEFT JOIN sales_order_rpd so 
        ON toInt64OrNull(so.name) = pjpc.order_id 
      LEFT JOIN customer cust
        ON cust.customer_mapping = pjps.cust_erp 
      WHERE ${whereClause}
      ORDER BY pjp.posting_date DESC, pjp.code DESC
      LIMIT ${limit} OFFSET ${offset}
    `;

    // Execute queries
    const [countResult, dataResult] = await Promise.all([
      clickhouse.query({ query: countQuery, format: 'JSONEachRow' }),
      clickhouse.query({ query: dataQuery, format: 'JSONEachRow' }),
    ]);

    const countData = (await countResult.json()) as { total: number }[];
    const total = (countData[0]?.total) ?? 0;

    const data = await dataResult.json();

    // Calculate total pages
    const totalPages = Math.ceil(total / limit);

    // Prepare response
    const response: ApiResponse = {
      data: data as SalesmanPerformanceReport[],
      total,
      page,
      limit,
      totalPages,
      message: 'Success',
      filters: {
        from_date: fromDate,
        to_date: toDate,
        ...(region && region !== 'All Regions' && { region }),
        ...(branch && branch !== 'All Branches' && { branch }),
      },
    };

    return NextResponse.json(response, { 
      status: 200,
      headers: corsHeaders(origin)
    });
  } catch (error) {
    console.error('Error fetching salesman performance report:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'Internal server error',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { 
        status: 500,
        headers: corsHeaders(origin)
      }
    );
  }
}

// Handle OPTIONS request for CORS preflight
export async function OPTIONS(request: NextRequest) {
  const origin = request.headers.get('origin');
  return NextResponse.json({}, { 
    headers: corsHeaders(origin)
  });
}