import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, Edit, Trash2, Video } from 'lucide-react';
import SleepStatusBadge from '../dashboard/SleepStatusBadge';
import { formatDuration } from '../../utils/formatDuration';
import { useAuth } from '../../hooks/useAuth';

const ResidentTable = ({ residents = [], onEdit, onDelete }) => {
  const { role } = useAuth();
  const isAdmin = role === 'ADMIN';

  return (
    <div className="overflow-x-auto w-full border border-gray-100 rounded-2xl bg-white shadow-sm">
      <table className="min-w-full divide-y divide-gray-100 text-left text-sm text-gray-700">
        <thead className="bg-slate-50/50 text-xs font-bold text-gray-500 uppercase tracking-wider">
          <tr>
            <th scope="col" className="px-6 py-4">Name</th>
            <th scope="col" className="px-6 py-4">Age</th>
            <th scope="col" className="px-6 py-4">Gender</th>
            <th scope="col" className="px-6 py-4">Room & Bed</th>
            <th scope="col" className="px-6 py-4">Status</th>
            <th scope="col" className="px-6 py-4">Sleep Duration</th>
            <th scope="col" className="px-6 py-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50 bg-white font-medium text-gray-800">
          {residents.map((resident) => {
            const { id, name, age, gender, room, bed, status, currentSleepDuration, lastSession } = resident;
            
            // Determine sleep duration string
            let durationStr = 'N/A';
            if (status === 'SLEEPING' && currentSleepDuration !== null) {
              durationStr = formatDuration(currentSleepDuration, 's');
            } else if (lastSession && lastSession.durationSeconds) {
              durationStr = formatDuration(lastSession.durationSeconds, 's');
            }

            return (
              <tr key={id} className="hover:bg-slate-50/30 transition-colors duration-150">
                <td className="px-6 py-4.5 whitespace-nowrap">
                  <div className="flex flex-col">
                    <span className="font-bold text-gray-900">{name}</span>
                    <span className="text-[10px] font-mono text-gray-400">ID: {id}</span>
                  </div>
                </td>
                <td className="px-6 py-4.5 whitespace-nowrap text-gray-600">{age}</td>
                <td className="px-6 py-4.5 whitespace-nowrap text-gray-600 capitalize">{gender.toLowerCase()}</td>
                <td className="px-6 py-4.5 whitespace-nowrap">
                  <span className="px-2.5 py-1 bg-slate-100 text-slate-800 text-xs font-semibold rounded-md border border-slate-200">
                    Room {room} • Bed {bed}
                  </span>
                </td>
                <td className="px-6 py-4.5 whitespace-nowrap">
                  <SleepStatusBadge status={status} />
                </td>
                <td className="px-6 py-4.5 whitespace-nowrap text-gray-700 font-semibold">{durationStr}</td>
                <td className="px-6 py-4.5 whitespace-nowrap text-right">
                  <div className="flex items-center justify-end space-x-2.5">
                    {/* View Details */}
                    <Link
                      to={`/residents/${id}`}
                      className="p-2 text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700 rounded-lg transition-colors"
                      title="View Profile Details"
                    >
                      <Eye className="w-4.5 h-4.5" />
                    </Link>

                    {/* Admin Actions */}
                    {isAdmin && (
                      <>
                        <button
                          onClick={() => onEdit(resident)}
                          className="p-2 text-amber-600 hover:bg-amber-50 hover:text-amber-700 rounded-lg transition-colors"
                          title="Edit Resident"
                        >
                          <Edit className="w-4.5 h-4.5" />
                        </button>
                        <button
                          onClick={() => onDelete(id)}
                          className="p-2 text-rose-600 hover:bg-rose-50 hover:text-rose-700 rounded-lg transition-colors"
                          title="Delete Resident"
                        >
                          <Trash2 className="w-4.5 h-4.5" />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default ResidentTable;
