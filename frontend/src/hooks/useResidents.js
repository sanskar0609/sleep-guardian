import { useState, useMemo } from 'react';

export const useResidents = (residentsList) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [genderFilter, setGenderFilter] = useState('ALL');
  const [roomFilter, setRoomFilter] = useState('ALL');

  // Dynamically extract unique rooms from residents
  const rooms = useMemo(() => {
    const list = residentsList.map(r => r.room).filter(Boolean);
    return ['ALL', ...new Set(list)];
  }, [residentsList]);

  // Apply filters and search client-side
  const filteredResidents = useMemo(() => {
    return residentsList.filter((resident) => {
      // 1. Search term match (Name, Room, Bed, ID)
      const term = searchTerm.toLowerCase().trim();
      const matchesSearch = !term || 
        resident.name.toLowerCase().includes(term) ||
        String(resident.id).toLowerCase().includes(term) ||
        String(resident.room).toLowerCase().includes(term) ||
        String(resident.bed).toLowerCase().includes(term);

      // 2. Status filter match
      const matchesStatus = statusFilter === 'ALL' || 
        resident.status.toUpperCase() === statusFilter.toUpperCase();

      // 3. Gender filter match
      const matchesGender = genderFilter === 'ALL' || 
        resident.gender.toUpperCase() === genderFilter.toUpperCase();

      // 4. Room filter match
      const matchesRoom = roomFilter === 'ALL' || 
        resident.room === roomFilter;

      return matchesSearch && matchesStatus && matchesGender && matchesRoom;
    });
  }, [residentsList, searchTerm, statusFilter, genderFilter, roomFilter]);

  return {
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    genderFilter,
    setGenderFilter,
    roomFilter,
    setRoomFilter,
    rooms,
    filteredResidents
  };
};

export default useResidents;
