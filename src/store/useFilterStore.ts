import apiClient from '@/lib/config/interceptor';
import { promises } from 'dns';
import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

interface User {
  id: number;
  username: string;
  email: string;
  name: string;
  first_name: string;
  full_name: string;
  role: string;
  user_type: string;
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

interface UserFilterState {
    users : User[]
    filteredUsers: User[]
    searchTerm: string;
    roleFilter: string;
    statusFilter: string;
    loading: boolean;
    error: string | null;

    fetchUsers : () => Promise<void>
    setUsers : (user: User[]) => void
    setRoleFilter : (roleFilter: string) => void
    setStatusFilter: (status: string) => void;
    filterUsers: (filtered: User[]) => void;
    addUser: (user: User) => void;
    updateUser: (id: number, updates: Partial<User>) => void;
    deleteUser: (id: number) => void;
    reset: () => void;
} 


export const useUserStore = create<UserFilterState>()(
  devtools(
    (set, get) => ({
      users : [],
      filteredUsers: [],
      loading: false,
      error: null,


      fetchUsers : async () => {
        set({loading: true})
        try {
        const response = await apiClient.get('/api/v1/users')
        if (response.data.status == 'success') {
          set ({
            users : response.data.data,
            filteredUsers : response.data.data,
            loading: false
          })
        }
      } catch (error) {
        set({error:'error fecth'})
      }
      },

      filterUsers : (filtered) => {
        set({filteredUsers : filtered})
      }
      


      
    })
  )
)