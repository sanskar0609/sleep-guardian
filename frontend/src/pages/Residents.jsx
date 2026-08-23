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
  const [selectedFiles, setSelectedFiles] = useState([]);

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
    setSelectedFiles([]);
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
    setSelectedFiles([]);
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

    if (!editingResident && selectedFiles.length !== 5) {
      setFormError('Please select exactly 5 face registration photos.');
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
        const res = await personApi.createPerson(payload);
        const personId = res.data?.id;

        if (personId && selectedFiles.length > 0) {
          const formDataObj = new FormData();
          selectedFiles.forEach((file) => {
            formDataObj.append('files', file);
          });
          await personApi.registerFaces(personId, formDataObj);
        }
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

                  {/* Face Photo Registration */}
                  {!editingResident && (
                    <div className="col-span-2 space-y-2">
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                        Face Registration Photos (Required: Exactly 5 photos)
                      </label>
                      <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-slate-200 border-dashed rounded-2xl bg-slate-50 hover:bg-slate-100/50 hover:border-slate-300 transition-colors cursor-pointer relative">
                        <div className="space-y-1 text-center pointer-events-none">
                          <svg className="mx-auto h-10 w-10 text-slate-400" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true">
                            <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                          <div className="flex text-xs text-slate-650 justify-center">
                            <span className="font-semibold text-indigo-600">Click to upload face images</span>
                          </div>
                          <p className="text-[10px] text-slate-400">PNG, JPG, JPEG (Exactly 5 files)</p>
                        </div>
                        <input
                          id="face-photos"
                          type="file"
                          multiple
                          accept="image/*"
                          onChange={(e) => {
                            const files = Array.from(e.target.files);
                            setSelectedFiles(files);
                          }}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                      </div>

                      {selectedFiles.length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            <span>Selected Files ({selectedFiles.length} of 5)</span>
                            {selectedFiles.length !== 5 && (
                              <span className="text-amber-500 font-extrabold flex items-center gap-1 normal-case tracking-normal">
                                <AlertTriangle className="w-3.5 h-3.5" /> Please select exactly 5 images.
                              </span>
                            )}
                          </div>
                          <div className="grid grid-cols-5 gap-2 mt-1.5">
                            {selectedFiles.map((file, idx) => {
                              const url = URL.createObjectURL(file);
                              return (
                                <div key={idx} className="relative aspect-square rounded-xl overflow-hidden border border-slate-100 bg-slate-100 shadow-inner group">
                                  <img src={url} alt={`preview ${idx}`} className="w-full h-full object-cover" />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const files = selectedFiles.filter((_, i) => i !== idx);
                                      setSelectedFiles(files);
                                    }}
                                    className="absolute top-1 right-1 p-0.5 bg-slate-900/60 rounded-full text-white hover:bg-slate-900 transition-colors"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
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
