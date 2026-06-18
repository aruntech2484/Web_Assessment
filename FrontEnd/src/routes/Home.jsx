import { useState, useEffect, useContext } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Table,
  Tag,
  Button,
  Modal,
  Form,
  Input,
  InputNumber,
  Select,
  DatePicker,
  Card,
  Row,
  Col,
  Progress,
  Space,
  Popconfirm,
  Tooltip
} from 'antd';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faPlus,
  faArrowUp,
  faArrowDown,
  faWallet,
  faEdit,
  faTrash,
  faSearch,
  faCoins
} from '@fortawesome/free-solid-svg-icons';
import dayjs from 'dayjs';

import Api from '../helpers/core/Api';
import ContentPanel from '../components/core/layout/ContentPanel';
import MessageContext from '../helpers/core/MessageContext';

const { Option } = Select;

const Home = () => {
  const { t } = useTranslation();
  const { loadingMsg, savedMsg, errorMsg } = useContext(MessageContext);

  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Search & Filters state
  const [searchText, setSearchText] = useState('');
  const [filterType, setFilterType] = useState('all');

  // Modal & Form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [form] = Form.useForm();

  // Load transactions on component mount
  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const res = await Api.get('/transactions');
      setTransactions(res.data || []);
    } catch (err) {
      console.error('Failed to fetch transactions:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAddModal = () => {
    setEditingTransaction(null);
    form.resetFields();
    form.setFieldsValue({
      type: 'expense',
      date: dayjs()
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (record) => {
    setEditingTransaction(record);
    form.setFieldsValue({
      type: record.type,
      amount: record.amount,
      description: record.description,
      date: record.date ? dayjs(record.date) : dayjs()
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    const key = loadingMsg();
    try {
      await Api.delete(`/transactions/${id}`);
      savedMsg(key, 'Transaction deleted successfully');
      fetchTransactions();
    } catch (err) {
      errorMsg(key, err);
    }
  };

  const handleFormSubmit = async (values) => {
    const key = loadingMsg();
    try {
      const payload = {
        type: values.type,
        amount: Number(values.amount),
        description: values.description.trim(),
        date: values.date ? values.date.toISOString() : new Date().toISOString()
      };

      if (editingTransaction) {
        await Api.patch(`/transactions/${editingTransaction._id}`, payload);
        savedMsg(key, 'Transaction updated successfully');
      } else {
        await Api.post('/transactions', payload);
        savedMsg(key, 'Transaction added successfully');
      }

      setIsModalOpen(false);
      form.resetFields();
      setEditingTransaction(null);
      fetchTransactions();
    } catch (err) {
      errorMsg(key, err);
    }
  };

  // Calculations
  const incomeTransactions = transactions.filter((t) => t.type === 'income');
  const expenseTransactions = transactions.filter((t) => t.type === 'expense');

  const totalIncome = incomeTransactions.reduce((acc, curr) => acc + curr.amount, 0);
  const totalExpense = expenseTransactions.reduce((acc, curr) => acc + curr.amount, 0);
  const netBalance = totalIncome - totalExpense;

  const expenseRatio = totalIncome > 0 ? (totalExpense / totalIncome) * 100 : 0;
  const formatCurrency = (val) => `$${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  // Filtered transactions for the table display
  const filteredTransactions = transactions.filter((t) => {
    const matchesSearch = t.description.toLowerCase().includes(searchText.toLowerCase());
    const matchesType = filterType === 'all' || t.type === filterType;
    return matchesSearch && matchesType;
  });

  const columns = [
    {
      title: 'Date',
      dataIndex: 'date',
      key: 'date',
      render: (text) => dayjs(text).format('YYYY-MM-DD HH:mm'),
      sorter: (a, b) => new Date(a.date) - new Date(b.date),
      defaultSortOrder: 'descend'
    },
    {
      title: 'Description',
      dataIndex: 'description',
      key: 'description',
      sorter: (a, b) => a.description.localeCompare(b.description)
    },
    {
      title: 'Type',
      dataIndex: 'type',
      key: 'type',
      render: (type) => {
        const color = type === 'income' ? 'success' : 'error';
        return <Tag color={color}>{type.toUpperCase()}</Tag>;
      },
      filters: [
        { text: 'Income', value: 'income' },
        { text: 'Expense', value: 'expense' }
      ],
      onFilter: (value, record) => record.type === value
    },
    {
      title: 'Amount',
      dataIndex: 'amount',
      key: 'amount',
      render: (amount, record) => {
        const isIncome = record.type === 'income';
        return (
          <span className={isIncome ? 'text-green-600 font-semibold' : 'text-rose-600 font-semibold'}>
            {isIncome ? '+' : '-'} {formatCurrency(amount)}
          </span>
        );
      },
      sorter: (a, b) => a.amount - b.amount
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Space size="middle">
          <Tooltip title="Edit">
            <Button
              type="text"
              icon={<FontAwesomeIcon icon={faEdit} className="text-blue-500" />}
              onClick={() => handleOpenEditModal(record)}
            />
          </Tooltip>
          <Tooltip title="Delete">
            <Popconfirm
              title="Delete this transaction?"
              description="Are you sure you want to delete this item?"
              onConfirm={() => handleDelete(record._id)}
              okText="Yes"
              cancelText="No"
            >
              <Button
                type="text"
                danger
                icon={<FontAwesomeIcon icon={faTrash} />}
              />
            </Popconfirm>
          </Tooltip>
        </Space>
      )
    }
  ];

  return (
    <ContentPanel
      title="Expense & Income Diary"
      loading={loading}
      titleAction={
        <Button
          type="primary"
          icon={<FontAwesomeIcon icon={faPlus} className="mr-2" />}
          onClick={handleOpenAddModal}
        >
          Add Entry
        </Button>
      }
    >
      <div className="space-y-6">
        {/* KPI Cards Row */}
        <Row gutter={[16, 16]}>
          <Col xs={24} md={8}>
            <Card className="shadow-md border-0 bg-gradient-to-br from-indigo-50 to-white dark:from-slate-800 dark:to-slate-900">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-gray-500 text-sm font-medium uppercase tracking-wider mb-1">
                    Net Balance
                  </p>
                  <h3 className={`text-2xl font-bold ${netBalance >= 0 ? 'text-indigo-700 dark:text-indigo-400' : 'text-rose-600'}`}>
                    {formatCurrency(netBalance)}
                  </h3>
                </div>
                <div className="bg-indigo-100 dark:bg-indigo-900 p-3.5 rounded-full text-indigo-600 dark:text-indigo-300">
                  <FontAwesomeIcon icon={faWallet} size="lg" />
                </div>
              </div>
            </Card>
          </Col>

          <Col xs={24} md={8}>
            <Card className="shadow-md border-0 bg-gradient-to-br from-emerald-50 to-white dark:from-slate-800 dark:to-slate-900">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-gray-500 text-sm font-medium uppercase tracking-wider mb-1">
                    Total Income
                  </p>
                  <h3 className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(totalIncome)}
                  </h3>
                </div>
                <div className="bg-emerald-100 dark:bg-emerald-900 p-3.5 rounded-full text-emerald-600 dark:text-emerald-300">
                  <FontAwesomeIcon icon={faArrowUp} size="lg" />
                </div>
              </div>
            </Card>
          </Col>

          <Col xs={24} md={8}>
            <Card className="shadow-md border-0 bg-gradient-to-br from-rose-50 to-white dark:from-slate-800 dark:to-slate-900">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-gray-500 text-sm font-medium uppercase tracking-wider mb-1">
                    Total Expense
                  </p>
                  <h3 className="text-2xl font-bold text-rose-600 dark:text-rose-400">
                    {formatCurrency(totalExpense)}
                  </h3>
                </div>
                <div className="bg-rose-100 dark:bg-rose-900 p-3.5 rounded-full text-rose-600 dark:text-rose-300">
                  <FontAwesomeIcon icon={faArrowDown} size="lg" />
                </div>
              </div>
            </Card>
          </Col>
        </Row>

        {/* Savings Tracker Progress */}
        {totalIncome > 0 && (
          <Card className="shadow-sm border border-gray-100">
            <Row gutter={[16, 16]} align="middle">
              <Col xs={24} md={18}>
                <h4 className="text-base font-semibold text-gray-700 mb-1">
                  Budget Spent Ratio
                </h4>
                <p className="text-gray-500 text-xs mb-3">
                  Percentage of your income consumed by expenses.
                </p>
                <Progress
                  percent={parseFloat(expenseRatio.toFixed(1))}
                  status={expenseRatio > 100 ? 'exception' : 'normal'}
                  strokeColor={{
                    '0%': '#10b981',
                    '100%': '#f43f5e'
                  }}
                />
              </Col>
              <Col xs={24} md={6} className="text-center">
                <div className="border-l border-gray-100 pl-4 py-1 hidden md:block">
                  <div className="text-gray-500 text-xs font-semibold uppercase mb-1">
                    Savings Rate
                  </div>
                  <div className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
                    {expenseRatio < 100 ? (100 - expenseRatio).toFixed(1) : 0}%
                  </div>
                </div>
              </Col>
            </Row>
          </Card>
        )}

        {/* Filters and List Card */}
        <Card className="shadow-md">
          {/* Filters Bar */}
          <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 mb-6">
            <Input
              placeholder="Search description..."
              prefix={<FontAwesomeIcon icon={faSearch} className="text-gray-400 mr-2" />}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="max-w-md"
              allowClear
            />

            <Select
              value={filterType}
              onChange={setFilterType}
              className="w-full md:w-48"
              suffixIcon={<FontAwesomeIcon icon={faCoins} className="text-gray-400" />}
            >
              <Option value="all">All Transactions</Option>
              <Option value="income">Incomes Only</Option>
              <Option value="expense">Expenses Only</Option>
            </Select>
          </div>

          {/* Transactions Table */}
          <Table
            dataSource={filteredTransactions}
            columns={columns}
            rowKey="_id"
            pagination={{ pageSize: 10 }}
            className="border border-gray-100 rounded-lg overflow-hidden"
          />
        </Card>
      </div>

      {/* Add / Edit Transaction Modal */}
      <Modal
        title={editingTransaction ? 'Edit Transaction Entry' : 'Add New Transaction Entry'}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleFormSubmit}
          initialValues={{
            type: 'expense',
            date: dayjs()
          }}
          className="mt-4"
        >
          <Form.Item
            name="type"
            label="Transaction Type"
            rules={[{ required: true, message: 'Please select a type' }]}
          >
            <Select placeholder="Select type">
              <Option value="income">Income (+)</Option>
              <Option value="expense">Expense (-)</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="amount"
            label="Amount ($)"
            rules={[
              { required: true, message: 'Please input an amount' },
              { type: 'number', min: 0.01, message: 'Amount must be greater than 0' }
            ]}
          >
            <InputNumber
              className="w-full"
              placeholder="0.00"
              precision={2}
              min={0.01}
            />
          </Form.Item>

          <Form.Item
            name="description"
            label="Description"
            rules={[
              { required: true, message: 'Please enter a description' },
              { whitespace: true, message: 'Description cannot be blank' }
            ]}
          >
            <Input placeholder="e.g. Rent, Freelance Payment, Coffee" maxLength={255} />
          </Form.Item>

          <Form.Item
            name="date"
            label="Transaction Date"
            rules={[{ required: true, message: 'Please select date' }]}
          >
            <DatePicker className="w-full" showTime format="YYYY-MM-DD HH:mm" />
          </Form.Item>

          <Form.Item className="mb-0 flex justify-end">
            <Space>
              <Button onClick={() => setIsModalOpen(false)}>Cancel</Button>
              <Button type="primary" htmlType="submit">
                {editingTransaction ? 'Save Changes' : 'Create Entry'}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </ContentPanel>
  );
};

export default Home;
