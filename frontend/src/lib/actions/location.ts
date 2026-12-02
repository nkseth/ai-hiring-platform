'use server';

import { authGet } from '../api';

interface LocationOption {
  id: number;
  name: string;
  iso2: string;
}
export interface Country extends LocationOption {}
export interface State extends LocationOption {}
export interface Country {
  id: number;
  name: string;
  iso2: string;
}

export interface State {
  id: number;
  name: string;
  iso2: string;
}

export interface City {
  id: number;
  name: string;
}

// Countries API
export const getCountries = async () => {
  const res = await authGet(`/common/countries`);
  console.log('Fetched countries:', res);
  return res.data
};

// States API
export const getStates = async (countryCode: string) => {
  const res = await authGet(`/common/countries/${countryCode}/states`);
  return res.data
};

// Cities API
export const getCities = async (countryCode: string, stateCode: string) => {
  const res = await authGet(
    `/common/countries/${countryCode}/states/${stateCode}/cities`
  );
  return res.data
};
