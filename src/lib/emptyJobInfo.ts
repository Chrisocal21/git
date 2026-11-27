import type { JobInfo } from '@/types/fldr'

/** What a job's info starts from the first time one of its fields is filled in */
export function emptyJobInfo(): JobInfo {
  return {
    job_title: null,
    client_name: null,
    distributor_name: null,
    item: null,
    quantity: null,
    job_type: null,
    client_contact_name: null,
    client_contact_phone: null,
    client_contact_email: null,
    event_details: null,
    reference_links: [],
    team_members: [],
    pre_engrave_details: null,
    show_up_time: null,
    job_start_time: null,
    job_end_time: null,
    break_start_time: null,
    break_end_time: null,
    use_daily_schedule: false,
    daily_start_time: null,
    daily_end_time: null,
    daily_break_start: null,
    daily_break_end: null,
    prompt_1: null,
    prompt_2: null,
  }
}
