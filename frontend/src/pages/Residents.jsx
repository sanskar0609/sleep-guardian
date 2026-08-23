import React, { useState } from 'react';
import { useDashboard } from '../hooks/useDashboard';
import { useResidents } from '../hooks/useResidents';
import { useAuth } from '../hooks/useAuth';
import { personApi } from '../api/personApi';
import PageHeader from '../components/layout/PageHeader';
import ResidentSearch from '../components/residents/ResidentSearch';
import ResidentFilters from '../components/residents/ResidentFilters';
import ResidentTable from '../components/residents/ResidentTable';
import ResidentCard from '../components/residents/ResidentCard';
import Loading from '../components/common/Loading';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import { Plus, X, UserPlus, Save, AlertTriangle } from 'lucide-react';

const Residents = () => {
  const { role } = useAuth();
  const isAdmin = role === 'ADMIN';

  // 1. Fetch live residents data (which derives statuses)
  const { residents, loading, error, refresh } = useDashboard(10000);

  // 2. Search & filter hooks
  const {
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
  } = useResidents(residents);

  // 3. Modal management
  const [modalOpen, setModalOpen] = useState(false);
  const [editingResident, setEditingResident] = useState(null);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    gender: 'MALE',
    room: '',
    bed: '',
    guardianName: '',
    guardianContact: ''
  });

  const openAddModal = () => {
    setEditingResident(null);
    setFormData({
      name: '',
      age: '',
      gender: 'MALE',
      room: '',
      bed: '',
      guardianName: '',
      guardianContact: ''
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (resident) => {
    setEditingResident(resident);
    setFormData({
      name: resident.name || '',
      age: resident.age || '',
      gender: resident.gender || 'MALE',
      room: resident.room || '',
      bed: resident.bed || '',
      guardianName: resident.guardianName || '',
      guardianContact: resident.guardianContact || ''
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to remove this resident? This action cannot be undone.')) {
      return;
    }
    try {
      await personApi.deletePerson(id);
      refresh();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete resident.');
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.age || !formData.room || !formData.bed || !formData.guardianName || !formData.guardianContact) {
      setFormError('Please fill in all fields.');
      return;
    }

    if (isNaN(formData.age) || parseInt(formData.age) < 0 || parseInt(formData.age) > 130) {
      setFormError('Please enter a valid age (0 - 130).');
      return;
    }

    setFormError('');
    setSubmitting(true);

    try {
      const payload = {
        ...formData,
        age: parseInt(formData.age)
      };

      if (editingResident) {
        await personApi.updatePerson(editingResident.id, payload);
      } else {
        await personApi.createPerson(payload);
      }
      setModalOpen(false);
      refresh();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save resident information.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && residents.length === 0) {
    return <Loading fullPage />;
  }

  if (error && residents.length === 0) {
    return <ErrorMessage message={error} onRetry={refresh} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="Residents"
        description="Monitor current states, view details, or update sleep profiles."
      >
        {isAdmin && (
          <button
            onClick={openAddModal}
            className="flex items-center space-x-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-sm transition-all shadow-md shadow-indigo-600/10 hover:shadow-indigo-600/20 active:scale-98"
          >
            <Plus className="w-4.5 h-4.5" />
            <span>Add Resident</span>
          </button>
        )}
      </PageHeader>

      {/* Filter and Search Bar */}
      <div className="bg-slate-50 border border-gray-100 p-5 rounded-2xl flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
        <ResidentSearch value={searchTerm} onChange={setSearchTerm} />
        <ResidentFilters
          status={statusFilter}
          onStatusChange={setStatusFilter}
          gender={genderFilter}
          onGenderChange={setGenderFilter}
          room={roomFilter}
          onRoomChange={setRoomFilter}
          rooms={rooms}
        />
      </div>

      {/* Main List */}
      {filteredResidents.length === 0 ? (
        <EmptyState
          title="No Matching Residents"
          description="Try broadening your filters or adjusting your search term."
        />
      ) : (
        <>
          {/* Responsive Layouts: Table for md and above, Cards for small screens */}
          <div className="hidden md:block">
            <ResidentTable
              residents={filteredResidents}
              onEdit={openEditModal}
              onDelete={handleDelete}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 md:hidden">
            {filteredResidents.map((res) => (
              <ResidentCard
                key={res.id}
                resident={res}
                onEdit={openEditModal}
                onDelete={handleDelete}
              />
            ))}
          </div>
        </>
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs px-4">
          <div className="bg-white border border-gray-100 w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-gray-100 bg-slate-50/50 flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <UserPlus className="w-5.5 h-5.5 text-indigo-600" />
                <h3 className="font-bold text-gray-900 text-lg">
                  {editingResident ? 'Edit Resident Profile' : 'Register New Resident'}
                </h3>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100 transition-colors"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleFormSubmit}>
              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                {formError && (
                  <div className="p-4 bg-rose-50 border border-rose-100 rounded-xl flex items-start space-x-2 text-rose-700 text-xs font-semibold">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  {/* Name */}
                  <div className="col-span-2 space-y-1.5">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Full Name</label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Rahul Sharma"
                      className="block w-full px-3.5 py-2.5 bg-slate-50 border border-gray-200 rounded-xl text-sm placeholder-gray-400 text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all duration-200"
                    />
                  </div>

                  {/* Age */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Age (Years)</label>
                    <input
                      type="number"
                      required
                      value={formData.age}
                      onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                      placeholder="72"
                      min="0"
                      max="130"
                      className="block w-full px-3.5 py-2.5 bg-slate-50 border border-gray-200 rounded-xl text-sm placeholder-gray-400 text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all duration-200"
                    />
                  </div>

                  {/* Gender */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Gender</label>
                    <select
                      value={formData.gender}
                      onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                      className="block w-full px-3.5 py-2.5 bg-slate-50 border border-gray-200 rounded-xl text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all duration-200 font-medium"
                    >
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>

                  {/* Room */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Room Number</label>
                    <input
                      type="text"
                      required
                      value={formData.room}
                      onChange={(e) => setFormData({ ...formData, room: e.target.value })}
                      placeholder="101"
                      className="block w-full px-3.5 py-2.5 bg-slate-50 border border-gray-200 rounded-xl text-sm placeholder-gray-400 text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all duration-200"
                    />
                  </div>

                  {/* Bed */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Bed Designation</label>
                    <input
                      type="text"
                      required
                      value={formData.bed}
                      onChange={(e) => setFormData({ ...formData, bed: e.target.value })}
                      placeholder="A"
                      className="block w-full px-3.5 py-2.5 bg-slate-50 border border-gray-200 rounded-xl text-sm placeholder-gray-400 text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all duration-200"
                    />
                  </div>

                  {/* Guardian Name */}
                  <div className="col-span-2 space-y-1.5">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Guardian Name</label>
                    <input
                      type="text"
                      required
                      value={formData.guardianName}
                      onChange={(e) => setFormData({ ...formData, guardianName: e.target.value })}
                      placeholder="Amit Sharma"
                      className="block w-full px-3.5 py-2.5 bg-slate-50 border border-gray-200 rounded-xl text-sm placeholder-gray-400 text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all duration-200"
                    />
                  </div>

                  {/* Guardian Contact */}
                  <div className="col-span-2 space-y-1.5">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Guardian Contact (Phone)</label>
                    <input
                      type="text"
                      required
                      value={formData.guardianContact}
                      onChange={(e) => setFormData({ ...formData, guardianContact: e.target.value })}
                      placeholder="+919876543210"
                      className="block w-full px-3.5 py-2.5 bg-slate-50 border border-gray-200 rounded-xl text-sm placeholder-gray-400 text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all duration-200"
                    />
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4.5 bg-slate-50 border-t border-gray-100 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-gray-200 text-gray-700 font-bold rounded-xl text-xs bg-white hover:bg-gray-55 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs transition-colors shadow-sm disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  <span>{submitting ? 'Saving...' : 'Save Profile'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Residents;
