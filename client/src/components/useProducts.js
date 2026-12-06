import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';

export default function useProducts(query = '') {
  const [state, setState] = useState({ products: [], loading: true, error: '' });
  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, loading: true }));
    api('/products' + query)
      .then((products) => live && setState({ products, loading: false, error: '' }))
      .catch((e) => live && setState({ products: [], loading: false, error: e.message }));
    return () => { live = false; };
  }, [query]);
  return state;
}
