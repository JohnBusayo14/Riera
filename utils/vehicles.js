// The ids are stored in the database, so only the labels can change.
const LABELS = {
  Motorbike: 'Motorbike',
  Sedan: 'Car',
  Bakkie: 'Pickup',
  Van: 'Panel van',
  Truck_4T: '4-ton truck',
  Truck_8T: '8-ton truck',
};

export const vehicleLabel = (id) => LABELS[id] || id;
