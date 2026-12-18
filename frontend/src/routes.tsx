import { createBrowserRouter } from 'react-router';
import { DashboardPage } from './dashboard/DashboardPage';
import { PipelinePage } from './pipeline/PipelinePage';
import { ContactPage } from './records/ContactPage';
import { DealPage } from './records/DealPage';
import { OrganizationPage } from './records/OrganizationPage';
import { ContactsPage } from './tables/ContactsPage';
import { DealsPage } from './tables/DealsPage';
import { OrganizationsPage } from './tables/OrganizationsPage';
import { Layout } from './ui/Layout';
import { Broken, Missing } from './ui/states';

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      {
        errorElement: <Broken />,
        children: [
          { path: '/', element: <DashboardPage /> },
          { path: '/organizations', element: <OrganizationsPage /> },
          { path: '/organizations/:id', element: <OrganizationPage /> },
          { path: '/contacts', element: <ContactsPage /> },
          { path: '/contacts/:id', element: <ContactPage /> },
          { path: '/deals', element: <DealsPage /> },
          { path: '/deals/:id', element: <DealPage /> },
          { path: '/pipeline', element: <PipelinePage /> },
          {
            path: '*',
            element: (
              <Missing title="There's nothing at this address" to="/" link="Go to the dashboard">
                Check the address, or choose a section from the menu.
              </Missing>
            ),
          },
        ],
      },
    ],
  },
]);
