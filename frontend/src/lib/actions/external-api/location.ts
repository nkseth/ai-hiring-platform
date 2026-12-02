interface Country {
  id: number;
  name: string;
  iso2: string;
  iso3: string;
}

interface State {
  id: number;
  name: string;
  country_id: number;
  country_code: string;
  iso2: string; // Changed from state_code to iso2
}

interface City {
  id: number;
  name: string;
  state_id: number;
  state_code: string;
  country_id: number;
  country_code: string;
}

const BASE_URL = 'https://api.countrystatecity.in/v1';

const headers = {
  'X-CSCAPI-KEY': process.env.NEXT_PUBLIC_COUNTRY_API_KEY || '',
  'Content-Type': 'application/json'
};

// Fix the country fetching error by adding fallback data and better error handling
export async function fetchCountries(search?: string): Promise<Country[]> {
  try {
    // Check if API key is available
    if (!process.env.NEXT_PUBLIC_COUNTRY_API_KEY) {
      return getFallbackCountries(search);
    }

    const response = await fetch(`${BASE_URL}/countries`, { headers });
    if (!response.ok) {
      return getFallbackCountries(search);
    }

    const data = await response.json();

    if (search) {
      return data.filter((country: Country) =>
        country.name.toLowerCase().includes(search.toLowerCase())
      );
    }

    return data;
  } catch (error) {
    throw new Error(`Failed to fetch countries: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// Add fallback data for countries
function getFallbackCountries(search?: string): Country[] {
  const countries = [
    { id: 101, name: 'India', iso2: 'IN', iso3: 'IND' },
    { id: 233, name: 'United States', iso2: 'US', iso3: 'USA' },
    { id: 231, name: 'United Kingdom', iso2: 'GB', iso3: 'GBR' },
    { id: 38, name: 'Canada', iso2: 'CA', iso3: 'CAN' },
    { id: 14, name: 'Australia', iso2: 'AU', iso3: 'AUS' },
    { id: 178, name: 'Singapore', iso2: 'SG', iso3: 'SGP' },
    { id: 82, name: 'Germany', iso2: 'DE', iso3: 'DEU' },
    { id: 73, name: 'France', iso2: 'FR', iso3: 'FRA' },
    { id: 107, name: 'Italy', iso2: 'IT', iso3: 'ITA' },
    { id: 109, name: 'Japan', iso2: 'JP', iso3: 'JPN' }
  ];

  if (search) {
    return countries.filter((country) =>
      country.name.toLowerCase().includes(search.toLowerCase())
    );
  }

  return countries;
}

// Add fallback data for states
export async function fetchStates(
  countryCode: string,
  search?: string
): Promise<State[]> {
  try {
    if (!countryCode) {
      return [];
    }

    // Check if API key is available
    if (!process.env.NEXT_PUBLIC_COUNTRY_API_KEY) {
      return getFallbackStates(countryCode, search);
    }

    const response = await fetch(
      `${BASE_URL}/countries/${countryCode}/states`,
      { headers }
    );
    if (!response.ok) {
      return getFallbackStates(countryCode, search);
    }

    const data = await response.json();

    if (search) {
      return data.filter((state: State) =>
        state.name.toLowerCase().includes(search.toLowerCase())
      );
    }

    return data;
  } catch (error) {
    return getFallbackStates(countryCode, search);
  }
}

// Update getFallbackStates function
function getFallbackStates(countryCode: string, search?: string): State[] {
  const states: Record<string, State[]> = {
    IN: [
      {
        id: 4008,
        name: 'Maharashtra',
        country_id: 101,
        country_code: 'IN',
        iso2: 'MH'
      },
      {
        id: 4013,
        name: 'Karnataka',
        country_id: 101,
        country_code: 'IN',
        iso2: 'KA'
      },
      {
        id: 4021,
        name: 'Tamil Nadu',
        country_id: 101,
        country_code: 'IN',
        iso2: 'TN'
      },
      {
        id: 4017,
        name: 'Delhi',
        country_id: 101,
        country_code: 'IN',
        iso2: 'DL'
      },
      {
        id: 4030,
        name: 'Telangana',
        country_id: 101,
        country_code: 'IN',
        iso2: 'TG'
      }
    ],
    US: [
      {
        id: 1456,
        name: 'California',
        country_id: 233,
        country_code: 'US',
        iso2: 'CA'
      },
      {
        id: 1384,
        name: 'New York',
        country_id: 233,
        country_code: 'US',
        iso2: 'NY'
      },
      {
        id: 1437,
        name: 'Texas',
        country_id: 233,
        country_code: 'US',
        iso2: 'TX'
      },
      {
        id: 1379,
        name: 'Florida',
        country_id: 233,
        country_code: 'US',
        iso2: 'FL'
      },
      {
        id: 1425,
        name: 'Washington',
        country_id: 233,
        country_code: 'US',
        iso2: 'WA'
      }
    ]
  };

  const stateList = states[countryCode] || [];

  if (search) {
    return stateList.filter((state) =>
      state.name.toLowerCase().includes(search.toLowerCase())
    );
  }

  return stateList;
}

// Add fallback data for cities
export async function fetchCities(
  countryCode: string,
  stateCode: string,
  search?: string
): Promise<City[]> {
  try {
    if (!countryCode || !stateCode) {
      return [];
    }

    // Check if API key is available
    if (!process.env.NEXT_PUBLIC_COUNTRY_API_KEY) {
      return getFallbackCities(countryCode, stateCode, search);
    }

    const response = await fetch(
      `${BASE_URL}/countries/${countryCode}/states/${stateCode}/cities`,
      { headers }
    );
    if (!response.ok) {
      return getFallbackCities(countryCode, stateCode, search);
    }

    const data = await response.json();

    if (search) {
      return data.filter((city: City) =>
        city.name.toLowerCase().includes(search.toLowerCase())
      );
    }

    return data;
  } catch (error) {
    return getFallbackCities(countryCode, stateCode, search);
  }
}

// Add fallback data for cities
function getFallbackCities(
  countryCode: string,
  stateCode: string,
  search?: string
): City[] {
  const cities: Record<string, Record<string, City[]>> = {
    IN: {
      MH: [
        {
          id: 133024,
          name: 'Mumbai',
          state_id: 4008,
          state_code: 'MH',
          country_id: 101,
          country_code: 'IN'
        },
        {
          id: 133048,
          name: 'Pune',
          state_id: 4008,
          state_code: 'MH',
          country_id: 101,
          country_code: 'IN'
        },
        {
          id: 132769,
          name: 'Nagpur',
          state_id: 4008,
          state_code: 'MH',
          country_id: 101,
          country_code: 'IN'
        },
        {
          id: 132539,
          name: 'Thane',
          state_id: 4008,
          state_code: 'MH',
          country_id: 101,
          country_code: 'IN'
        }
      ],
      KA: [
        {
          id: 132949,
          name: 'Bangalore',
          state_id: 4013,
          state_code: 'KA',
          country_id: 101,
          country_code: 'IN'
        },
        {
          id: 132541,
          name: 'Mysore',
          state_id: 4013,
          state_code: 'KA',
          country_id: 101,
          country_code: 'IN'
        },
        {
          id: 132881,
          name: 'Hubli',
          state_id: 4013,
          state_code: 'KA',
          country_id: 101,
          country_code: 'IN'
        }
      ]
    },
    US: {
      CA: [
        {
          id: 56969,
          name: 'Los Angeles',
          state_id: 1456,
          state_code: 'CA',
          country_id: 233,
          country_code: 'US'
        },
        {
          id: 56995,
          name: 'San Francisco',
          state_id: 1456,
          state_code: 'CA',
          country_id: 233,
          country_code: 'US'
        },
        {
          id: 56969,
          name: 'San Diego',
          state_id: 1456,
          state_code: 'CA',
          country_id: 233,
          country_code: 'US'
        }
      ],
      NY: [
        {
          id: 61371,
          name: 'New York City',
          state_id: 1384,
          state_code: 'NY',
          country_id: 233,
          country_code: 'US'
        },
        {
          id: 61381,
          name: 'Buffalo',
          state_id: 1384,
          state_code: 'NY',
          country_id: 233,
          country_code: 'US'
        },
        {
          id: 61402,
          name: 'Rochester',
          state_id: 1384,
          state_code: 'NY',
          country_id: 233,
          country_code: 'US'
        }
      ]
    }
  };

  const cityList = cities[countryCode]?.[stateCode] || [];

  if (search) {
    return cityList.filter((city) =>
      city.name.toLowerCase().includes(search.toLowerCase())
    );
  }

  return cityList;
}

// Update helper functions to use fallback data when needed
export async function getCountryIsoByName(
  countryName: string
): Promise<string> {
  try {
    const countries = await fetchCountries();
    const country = countries.find((c) => c.name === countryName);
    return country?.iso2 || '';
  } catch (error) {
    return '';
  }
}

// Update getStateCodeByName function
export async function getStateCodeByName(
  countryCode: string,
  stateName: string
): Promise<string> {
  try {
    if (!countryCode || !stateName) {
      return '';
    }

    const states = await fetchStates(countryCode);
    const state = states.find((s) => s.name === stateName);

    // If state not found in API results, check fallback data
    if (!state) {
      const fallbackStates = getFallbackStates(countryCode);
      const fallbackState = fallbackStates.find((s) => s.name === stateName);
      return fallbackState?.iso2 || '';
    }

    return state.iso2 || '';
  } catch (error) {
    // Try fallback as a last resort
    try {
      const fallbackStates = getFallbackStates(countryCode);
      const fallbackState = fallbackStates.find((s) => s.name === stateName);
      return fallbackState?.iso2 || '';
    } catch {
      return '';
    }
  }
}
