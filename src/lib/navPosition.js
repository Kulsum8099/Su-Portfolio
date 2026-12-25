import { useMediaQuery } from './motion';
import { useSite } from './siteStore';

/** Where the navigation floats on this screen: top, bottom, left, right or none. */
export function useNavPosition() {
  const { navigation } = useSite().settings;
  const wide = useMediaQuery('(min-width: 900px) and (min-height: 480px)');
  if (!navigation.enabled) return 'none';
  return wide ? navigation.position : navigation.mobilePosition;
}
