import { Redirect } from 'expo-router';
import React from 'react';

const Onboarding = () => {
  return <Redirect href="/guest-lesson?replay=1" />;
};

export default Onboarding;
