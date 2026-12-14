// Define types
type Coordinates = {
    latitude: number;
    longitude: number;
  };
  
  type SelectedLocation = {
    address: string;
    coordinates: Coordinates;
    tag: string; // ensure you match AddressTag type
  };