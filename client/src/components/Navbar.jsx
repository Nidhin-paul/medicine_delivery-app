import { ShoppingCartIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';

const Navbar = () => {
  return (
    <nav className="bg-white shadow-sm fixed w-full z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center">
            <div className="h-8 w-8 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold">M</div>
            <span className="ml-2 text-xl font-semibold text-gray-800">Medicine Delivery</span>
          </Link>
          
          {/* Navigation Icons */}
          <div className="flex items-center space-x-4">
            <button className="p-2 rounded-full text-gray-500 hover:text-gray-600 hover:bg-gray-100">
              <MagnifyingGlassIcon className="h-6 w-6" />
            </button>
            <div className="relative">
              <button className="p-2 rounded-full text-gray-500 hover:text-gray-600 hover:bg-gray-100">
                <ShoppingCartIcon className="h-6 w-6" />
                <span className="absolute top-0 right-0 h-5 w-5 bg-blue-600 text-white text-xs rounded-full flex items-center justify-center">1</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
