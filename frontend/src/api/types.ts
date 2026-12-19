export type CountryResponse = {
  id: number;
  code: string;
  name: string;
};

export type CountryRequest = {
  code: string;
  name: string;
};

export type CityResponse = {
  id: number;
  country: CountryResponse;
  name: string;
};

export type CityRequest = {
  countryId: number;
  name: string;
};

export type AddressResponse = {
  id: number;
  city: CityResponse;
  postalCode: string;
  street: string | null;
  buildingNumber: string;
  apartmentNumber: string | null;
};

export type AddressRequest = {
  cityId: number;
  postalCode: string;
  street?: string | null;
  buildingNumber: string;
  apartmentNumber?: string | null;
};

export type CategoryResponse = {
  id: number;
  parentId: number | null;
  name: string;
  isActive: boolean;
};

export type CategoryRequest = {
  parentId?: number | null;
  name: string;
  isActive?: boolean;
};

export type UnitResponse = {
  id: number;
  symbol: string;
  name: string;
  allowsFraction: boolean;
  isActive: boolean;
};

export type UnitRequest = {
  symbol: string;
  name: string;
  allowsFraction?: boolean;
  isActive?: boolean;
};

export type SectionTypeResponse = {
  id: number;
  code: string;
  name: string;
  canBeRoot: boolean;
  isActive: boolean;
};

export type SectionTypeRequest = {
  code: string;
  name: string;
  canBeRoot?: boolean;
  isActive?: boolean;
};

export type ItemKind = "serializable" | "returnable" | "consumable";

export type ItemModelResponse = {
  id: number;
  categoryId: number;
  name: string;
  shortName: string;
  kind: ItemKind;
  unitId: number;
  minQuantity: number | null;
  description: string | null;
  isActive: boolean;
};

export type ItemModelRequest = {
  categoryId: number;
  name: string;
  shortName: string;
  kind: ItemKind;
  unitId: number;
  minQuantity?: number | null;
  description?: string | null;
  isActive?: boolean;
};

export type SectionResponse = {
  id: number;
  parentId: number | null;
  name: string;
  sectionTypeId: number;
  sectionTypeCode: string;
  sectionTypeName: string;
  isActive: boolean;
  depth: number;
  path: string;
};

export type SectionRequest = {
  parentId?: number | null;
  name: string;
  sectionTypeId: number;
  isActive?: boolean;
};
