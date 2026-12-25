// interface
interface ICity { id: string; city: string; address: string }

export function cityOptions(locations: ICity[]) {
  return locations.map((location) => ({ value: location.id, label: location.city }));
}
