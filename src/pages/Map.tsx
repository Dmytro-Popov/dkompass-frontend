import { useEffect } from 'react';
import { ServiceNavigator, type UserProfile } from '../components/service-navigator';

const DEFAULT_PROFILE: UserProfile = {
  city: 'Hamburg',
  hasChildren: false,
  employmentStatus: 'employed',
  completedSteps: [],
};

export function Map() {
  useEffect(() => {
    const previousBackground = document.body.style.backgroundColor;
    document.body.style.backgroundColor = 'var(--background-soft)';
    return () => {
      document.body.style.backgroundColor = previousBackground;
    };
  }, []);

  return <ServiceNavigator profile={DEFAULT_PROFILE} />;
}

export default Map;
